<script setup>
defineProps({ status: String });
const styles = {
  solid: "bg-emerald-100 text-emerald-800",
  shaky: "bg-amber-100 text-amber-800",
  new: "bg-stone-100 text-stone-500",
};
</script>

<template>
  <span :class="['rounded-full px-2 py-0.5 text-xs capitalize', styles[status] || styles.new]">{{ status }}</span>
</template>
