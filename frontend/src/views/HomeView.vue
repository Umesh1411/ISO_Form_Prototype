<template>
  <div>
    <Breadcrumb :items="[]" v-model="searchQuery" search-placeholder="Search Department or Form Code..." />

    <div style="background: linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%); border-radius: 14px; padding: 22px 26px; color: white; margin-bottom: 28px; box-shadow: 0 4px 15px rgba(37,99,235,0.2);">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:16px;">
        <div style="max-width:820px;">
          <div style="display:inline-block; background:rgba(255,255,255,0.2); padding:3px 10px; border-radius:20px; font-size:11px; font-weight:800; letter-spacing:0.5px; margin-bottom:8px;">
            INTEGRATED WORD DOCUMENT WORKSPACE • 18 ISO FORMS
          </div>
          <h2 style="font-size:20px; font-weight:800; margin-bottom:6px;">Automated In-Browser ISO Word Document Editor</h2>
          <p style="font-size:13px; color:#dbeafe; line-height:1.5;">
            Edit any institutional ISO maintenance form directly inside its authentic Word layout with auto-fetched department &amp; faculty identity, role-based approval hierarchy locking, exact <code>.docx</code> template downloads, and clean single-page printing.
          </p>
        </div>
      </div>
    </div>

    <div style="margin-bottom: 24px;">
      <h1 style="font-size:22px; font-weight:800; color:#0f172a; margin-bottom:6px;">Institutional ISO Maintenance Departments</h1>
      <p style="font-size:14px; color:#64748b;">Select a maintenance department below to open and edit any of its official ISO forms directly in the integrated Word canvas.</p>
    </div>

    <div class="card-grid">
      <div
        v-for="dept in filteredDepartments"
        :key="dept.id"
        class="educampus-card"
        @click="openDepartment(dept.id)"
      >
        <div class="card-top" :style="getTopGradient(dept.id)">
          <h3 :style="{ color: getHeadingColor(dept.id) }">{{ dept.name }}</h3>
          <span class="card-tag" :style="{ color: getAccentColor(dept.id) }">{{ dept.code }} • INTEGRATED WORD EDITOR</span>
        </div>

        <div class="card-curve-wrap">
          <div class="card-floating-icon" :style="{ color: getAccentColor(dept.id), borderColor: getBorderColor(dept.id) }">
            <svg v-if="dept.id === 'mechanical'" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>
            <svg v-else-if="dept.id === 'civil'" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="16" height="20" x="4" y="2" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M8 10h.01"/><path d="M16 10h.01"/><path d="M8 14h.01"/><path d="M16 14h.01"/></svg>
            <svg v-else width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
          </div>

          <h4 style="font-size:14px; font-weight:700; color:#1e293b; margin-bottom:4px;">{{ getFormSummary(dept.id) }}</h4>
          <p class="card-body-text">{{ dept.description }}</p>

          <div class="card-footer-meta">
            <span class="badge badge-blue">{{ getFormCount(dept.id) }} Forms Active</span>
            <span style="font-weight:700;" :style="{ color: getAccentColor(dept.id) }">Open Word Forms →</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import Breadcrumb from '../components/Breadcrumb.vue';
import { api } from '../services/api.js';
import { FALLBACK_DEPARTMENTS } from '../services/formsFallback.js';

const router = useRouter();
const searchQuery = ref('');
const departments = ref([...FALLBACK_DEPARTMENTS]);

onMounted(async () => {
  try {
    const res = await api.getDepartments();
    if (res.success && Array.isArray(res.data) && res.data.length > 0) {
      departments.value = res.data;
    }
  } catch (err) {
    console.warn('Using bundled department catalog (backend offline):', err.message);
  }
});

const filteredDepartments = computed(() => {
  if (!searchQuery.value.trim()) return departments.value;
  const q = searchQuery.value.toLowerCase();
  return departments.value.filter(d =>
    d.name.toLowerCase().includes(q) ||
    d.code.toLowerCase().includes(q) ||
    d.description?.toLowerCase().includes(q) ||
    getFormSummary(d.id).toLowerCase().includes(q)
  );
});

function getFormSummary(deptId) {
  if (deptId === 'mechanical') return 'FF 553, FF 554, FF 555 & FF 556';
  if (deptId === 'civil') return 'FF 401, FF 402, FF 403, FF 404 & FF 405';
  return 'FF 551, FF 552, FF 558, FF 560, FF 565, FF 568–571';
}

function getFormCount(deptId) {
  if (deptId === 'mechanical') return 4;
  if (deptId === 'civil') return 5;
  return 9;
}

function getTopGradient(deptId) {
  if (deptId === 'civil') return 'background: linear-gradient(135deg, #e0e7ff 0%, #ede9fe 100%);';
  if (deptId === 'electrical') return 'background: linear-gradient(135deg, #fef3c7 0%, #ffedd5 100%);';
  return '';
}

function getHeadingColor(deptId) {
  if (deptId === 'civil') return '#3730a3';
  if (deptId === 'electrical') return '#92400e';
  return '';
}

function getAccentColor(deptId) {
  if (deptId === 'civil') return '#4f46e5';
  if (deptId === 'electrical') return '#d97706';
  return '#2563eb';
}

function getBorderColor(deptId) {
  if (deptId === 'civil') return '#c7d2fe';
  if (deptId === 'electrical') return '#fde68a';
  return '#bfdbfe';
}

function openDepartment(deptId) {
  router.push(`/department/${deptId}`);
}
</script>
