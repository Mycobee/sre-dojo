export const SCENARIOS = [
{
  id:"failover-dns", title:"Checkout is slow after a failover", sev:"SEV2",
  blurb:"The payments database failed over half an hour ago. Checkout p99 is now ten times normal.",
  tags:["Networking","Databases","Kubernetes"],
  alert:"<strong>Paged.</strong> Checkout p99 latency is 4.2 s against a 500 ms SLO, starting 13:07. The payments database failed over to a new primary at 13:05. It's 13:40.",
  concepts:["2-0-1","2-1-1","2-2-1","4-2-1","5-2-0","10-0-1","10-1-0"],
  spec:`Time now: 13:40. Environment: AWS, Kubernetes. The checkout service (12 pods) calls payments-api (10 pods) over HTTP. payments-api connects to Postgres via the hostname payments-db.internal (Route 53 private zone record, TTL 7200).
At 13:05 the Postgres primary at 10.0.4.17 failed hard. The instance is down and packets to it are silently dropped, so connections hang until timeout. They are NOT refused. The replica was promoted and is primary at 10.0.4.22. Automation updated the DNS record to 10.0.4.22 at 13:06.
ROOT CAUSE: every Kubernetes node runs NodeLocal DNSCache, which cached the old answer around 13:00 with the 7200 s TTL. Pods still resolve payments-db.internal to 10.0.4.17 until about 15:00. payments-api has a 3 s connect timeout, so DB-backed requests time out. About 31% of payments-api requests fail. The rest are reads served from its Redis cache and succeed.
Evidence: dig from any pod returns 10.0.4.17 with a remaining TTL around 4800. Querying the Route 53 zone directly returns 10.0.4.22, TTL 7200. payments-api logs: "connect timed out: payments-db.internal/10.0.4.17:5432 after 3000ms". New primary 10.0.4.22 is healthy (CPU 12%, accepting connections, nothing from payments-api). Checkout pods, inventory, sessions-redis are healthy. Network path to 10.0.4.22 is fine. Cluster status / RDS console shows current primary 10.0.4.22.
WINNING MITIGATIONS: flush the stale cache (restart the node-local-dns pods) and then restart payments-api so it reconnects; OR override payments-db.internal to 10.0.4.22 for payments-api (hostAliases or config) and roll the pods. Restarting payments-api alone does NOT help, because it re-resolves through the same stale cache. Waiting for the TTL is not a mitigation, because impact would continue for about 80 more minutes. Scaling up payments-api doesn't help.
Long-term lessons for the debrief: use short TTLs (30 to 60 s) on failover records, or a DB endpoint or proxy that follows the primary.`
},
{
  id:"new-subdomain", title:"The new subdomain won't resolve", sev:"SEV3",
  blurb:"Marketing launched a page twenty minutes ago. Half the team can reach it, half can't.",
  tags:["Networking"],
  alert:"<strong>Ticket from marketing.</strong> launch.example.com went live at 10:20. Half the team gets \"site can't be reached.\" The other half sees the page fine. It's 10:40.",
  concepts:["2-0-1","2-2-1","10-0-1","10-1-0"],
  spec:`Time now: 10:40. launch.example.com was created in the authoritative DNS (Route 53 public zone) at 10:20: A record 203.0.113.50, TTL 300.
ROOT CAUSE: at 10:05, a marketing link-checker on the office network looked the name up before it existed and got NXDOMAIN. The office/VPN resolver (unbound at 10.1.0.2) cached that NXDOMAIN using the zone's SOA negative TTL of 3600 s, so it keeps answering NXDOMAIN until about 11:05.
Who's affected: everyone on the office network or the corporate VPN, since they use 10.1.0.2. People at home and off VPN use ISP or public resolvers and see the site fine. The web server itself is healthy.
Evidence: dig through 10.1.0.2 returns status NXDOMAIN, with the SOA in the authority section (SOA minimum 3600). dig @1.1.1.1 or @8.8.8.8 returns 203.0.113.50. Querying the authoritative nameservers returns the record. An affected laptop's browser shows DNS_PROBE_FINISHED_NXDOMAIN. curl straight to the IP with the right Host header works.
WINNING MITIGATIONS: flush that name from the corporate resolver's cache (e.g. unbound-control flush launch.example.com, or flush_negative), restart the resolver's cache, or temporarily point affected users at a public resolver. An /etc/hosts entry on one laptop only fixes that laptop: acknowledge it, but the match continues. Waiting until 11:05 is not a mitigation. Changing the record in Route 53 does nothing.
Long-term lessons for the debrief: create records before anything looks them up; consider a lower SOA negative TTL.`
},
{
  id:"five-second-stall", title:"Everything feels five seconds slow", sev:"SEV2",
  blurb:"Every outbound call from one fleet stalls before succeeding. Nothing is down.",
  tags:["Networking","Linux","Deploys"],
  alert:"<strong>Paged.</strong> Order-sync job duration jumped from 2 minutes to 40 minutes at 09:04. No errors anywhere. Every external API call from the worker fleet seems to take about 5 seconds before succeeding. It's 09:50.",
  concepts:["2-0-1","1-2-0","9-0-1","10-0-1","10-1-0"],
  spec:`Time now: 09:50. A fleet of 20 order-sync worker VMs (Ubuntu, systemd-resolved disabled, plain glibc resolver) calls external APIs over HTTPS, opening a new connection per call.
ROOT CAUSE: at 09:00 a config-management change ("dns-standardize", pipeline run #4821) rewrote /etc/resolv.conf to:
nameserver 10.0.0.5
nameserver 10.0.0.2
10.0.0.5 is a decommissioned DNS server; the host is gone and UDP queries get no response. glibc tries the first nameserver, waits the default 5 s timeout, then succeeds via 10.0.0.2. So every lookup takes about 5 s.
Evidence: no errors, CPU idle, memory fine, network otherwise fine. curl timing shows time_namelookup around 5.0 s, while connect and TLS are fast. dig api.vendor.com prints a timeout against 10.0.0.5#53, then answers from 10.0.0.2. strace on a worker shows sendto 10.0.0.5:53, then a poll that waits 5000 ms. ping 10.0.0.5 gets no reply. The config-management log shows the 09:00 change. Before 09:00, resolv.conf listed only 10.0.0.2.
WINNING MITIGATIONS: revert the config change, or remove 10.0.0.5 from resolv.conf (or put 10.0.0.2 first) across the fleet. Adding "options timeout:1" cuts the stall to about 1 s: acknowledge the improvement, but the match continues unless the dead server is also removed or demoted. Restarting workers doesn't help. Scaling the fleet doesn't help meaningfully.
Long-term lessons for the debrief: health-check nameservers, run a local caching resolver, canary config changes.`
}
];
