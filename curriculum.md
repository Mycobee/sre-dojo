# SRE Dojo Curriculum

## 0. Core
**Intro**
- Shell basics: navigation, files, pipes, redirection
- Environment variables and $PATH
- Git: commits, branches, remotes, merging

**Intermediate**
- Shell scripting: variables, conditionals, loops, exit codes
- Text processing: grep, sed, awk, jq
- SSH: keys, config, copying files

**Advanced**
- Writing safe scripts: set -euo pipefail, idempotency, dry runs
- Git: rebasing, bisect, recovering with reflog

## 1. Linux
**Intro**
- Processes and signals
- systemd services and logs
- Permissions, users, groups

**Intermediate**
- Memory: page cache, swap, OOM killer
- CPU and load average
- File descriptors and limits

**Advanced**
- Syscalls and strace
- cgroups and namespaces
- perf and flame graphs

## 2. Networking
**Intro**
- IP addresses and ports
- DNS: lookup path, records, TTL
- TCP vs UDP, HTTP basics

**Intermediate**
- CIDR, subnets, routing
- TCP connections: handshake, refused vs timeout
- TLS and certificates

**Advanced**
- Load balancing: L4 vs L7, health checks
- DNS caching and negative caching in depth
- Packet capture with tcpdump

## 3. Cloud
**Intro**
- Regions and availability zones
- Compute, object storage, block storage
- IAM: users, roles, policies

**Intermediate**
- VPCs, subnets, security groups
- Managed load balancers
- Autoscaling groups

**Advanced**
- Multi-AZ and multi-region design
- Private connectivity: peering, PrivateLink
- Cost drivers: data transfer, overprovisioning

## 4. Containers and Kubernetes
**Intro**
- Containers vs VMs, images, registries
- Pods, deployments, services
- kubectl: get, describe, logs

**Intermediate**
- Requests, limits, and probes
- ConfigMaps and secrets
- Horizontal autoscaling

**Advanced**
- Scheduling: affinity, taints, disruption budgets
- Cluster networking and DNS
- Debugging failure states: CrashLoopBackOff, OOMKilled, Pending

## 5. Databases
**Intro**
- Transactions and indexes
- Backups and restores

**Intermediate**
- Locking and isolation levels
- Replication and lag
- Connection pooling

**Advanced**
- Failover and split-brain
- Zero-downtime migrations
- Sharding

## 6. Message Brokers
**Intro**
- Queues vs logs vs pub/sub
- Why async

**Intermediate**
- Kafka: topics, partitions, offsets, consumer groups
- Delivery guarantees and idempotency
- Consumer lag

**Advanced**
- Ordering and rebalancing
- Dead-letter queues and poison messages
- Backpressure

## 7. Observability
**Intro**
- Metrics, logs, traces
- Golden signals

**Intermediate**
- Counters, gauges, histograms
- Structured logging
- Dashboards that answer questions

**Advanced**
- Distributed tracing
- Cardinality

## 8. Alerting and SLOs
**Intro**
- SLIs, SLOs, SLAs
- Alert on symptoms, not causes

**Intermediate**
- Error budgets
- Paging vs tickets, alert fatigue

**Advanced**
- Burn-rate alerts
- Choosing SLIs that reflect users

## 9. Deploys
**Intro**
- CI pipelines
- Deploys and rollbacks

**Intermediate**
- Rolling, blue/green, canary
- Feature flags

**Advanced**
- Infrastructure as code: Terraform state, plan, drift
- Safe database and config changes

## 10. Incidents
**Intro**
- Severity levels and on-call
- Mitigate first, root-cause later

**Intermediate**
- Troubleshooting: hypothesize, test, narrow
- Blameless postmortems

**Advanced**
- Cascading failures and retry storms
- Running multi-team incidents
