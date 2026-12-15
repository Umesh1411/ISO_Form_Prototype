<template>
  <div class="breadcrumb-bar">
    <nav class="breadcrumb-list" aria-label="Breadcrumb">
      <router-link to="/" title="Home" style="display:flex; align-items:center; gap:4px;">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
        <span>Home</span>
      </router-link>

      <template v-for="(item, index) in items" :key="index">
        <span style="color:#94a3b8;">/</span>
        <router-link v-if="item.to && index < items.length - 1" :to="item.to">
          {{ item.label }}
        </router-link>
        <span v-else class="breadcrumb-active">
          {{ item.label }}
        </span>
      </template>
    </nav>

    <!-- Centered Search Link matching screenshot -->
    <div class="search-box-wrap" v-if="showSearch">
      <input
        type="text"
        :value="modelValue"
        @input="$emit('update:modelValue', $event.target.value)"
        class="search-input"
        :placeholder="searchPlaceholder || 'Search Link...'"
      />
      <svg class="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
    </div>
  </div>
</template>

<script setup>
defineProps({
  items: {
    type: Array,
    default: () => []
  },
  showSearch: {
    type: Boolean,
    default: true
  },
  modelValue: {
    type: String,
    default: ''
  },
  searchPlaceholder: {
    type: String,
    default: 'Search Link...'
  }
});

defineEmits(['update:modelValue']);
</script>
