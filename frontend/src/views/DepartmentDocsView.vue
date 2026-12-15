<template>
  <div>
    <Breadcrumb
      :items="[{ label: deptLabel, to: `/department/${deptId}` }]"
      v-model="searchQuery"
      search-placeholder="Search Form Number, Title, or Template..."
    />

    <div style="background: linear-gradient(135deg, #eff6ff 0%, #f5f3ff 100%); border: 1.5px solid #bfdbfe; border-radius: 12px; padding: 18px 22px; margin-bottom: 24px; box-shadow: 0 2px 6px rgba(37,99,235,0.06);">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
        <div style="display:flex; align-items:flex-start; gap:12px;">
          <div style="background:#2563eb; color:white; width:38px; height:38px; border-radius:10px; display:flex; align-items:center; justify-content:center; font-size:20px; font-weight:800; flex-shrink:0;">
            📝
          </div>
          <div>
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <h2 style="font-size:16px; font-weight:800; color:#1e3a8a;">Integrated Word Document Editor — {{ deptLabel }}</h2>
              <span class="badge badge-green">{{ documents.length }} Official Forms Ready</span>
            </div>
            <p style="font-size:13px; color:#475569; margin-top:3px;">
              Select any form to edit inline directly inside its official Word template layout, save changes, print cleanly, or export the populated <code>.docx</code> file with exact institutional formatting.
            </p>
          </div>
        </div>

        <router-link to="/" class="btn btn-secondary btn-sm">
          ← All Departments
        </router-link>
      </div>
    </div>

    <div class="card-grid">
      <div
        v-for="doc in filteredDocuments"
        :key="doc.id"
        class="educampus-card"
        @click="openEditor(doc.id)"
      >
        <div class="card-top" :style="doc.has_hierarchy ? 'background: linear-gradient(135deg, #e0e7ff 0%, #ede9fe 100%);' : ''">
          <h3>{{ doc.form_number }}</h3>
          <span class="card-tag">{{ doc.category }}</span>
        </div>

        <div class="card-curve-wrap">
          <div class="card-floating-icon" :style="doc.has_hierarchy ? 'color:#4f46e5; border-color:#c7d2fe;' : ''">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><line x1="10" y1="9" x2="8" y2="9"/></svg>
          </div>

          <h4 style="font-size:15px; font-weight:700; color:#1e293b; margin-bottom:6px;">{{ doc.title }}</h4>
          <p class="card-body-text">{{ doc.description }}</p>

          <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px;">
            <span class="badge badge-blue">{{ doc.orientation === 'landscape' ? 'Landscape' : 'Portrait' }}</span>
            <span v-if="doc.has_hierarchy" class="badge badge-amber">Approval Hierarchy</span>
            <span v-else class="badge badge-green">Direct Entry</span>
          </div>

          <div class="card-footer-meta">
            <span style="font-size:11px;">{{ doc.template_filename }}</span>
            <span style="font-weight:700; color:#2563eb;">Open Word Editor →</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Breadcrumb from '../components/Breadcrumb.vue';
import { api } from '../services/api.js';
import { FALLBACK_DOCUMENTS } from '../services/formsFallback.js';

const route = useRoute();
const router = useRouter();
const deptId = computed(() => route.params.deptId);
const documents = ref(FALLBACK_DOCUMENTS.filter(d => d.department_id === route.params.deptId));
const searchQuery = ref('');

const deptNames = {
  mechanical: 'Mechanical Maintenance',
  civil: 'Civil Maintenance Housekeeping',
  electrical: 'Electrical Maintenance'
};

const deptLabel = computed(() => deptNames[deptId.value] || 'Department Forms');

async function loadForms() {
  documents.value = FALLBACK_DOCUMENTS.filter(d => d.department_id === deptId.value);
  try {
    const res = await api.getDocumentsByDepartment(deptId.value);
    if (res.success && Array.isArray(res.data) && res.data.length > 0) {
      documents.value = res.data;
    }
  } catch (err) {
    console.warn('Using bundled forms catalog (backend offline):', err.message);
  }
}

onMounted(loadForms);
watch(deptId, loadForms);

const filteredDocuments = computed(() => {
  if (!searchQuery.value.trim()) return documents.value;
  const q = searchQuery.value.toLowerCase();
  return documents.value.filter(d =>
    d.form_number.toLowerCase().includes(q) ||
    d.title.toLowerCase().includes(q) ||
    d.category?.toLowerCase().includes(q) ||
    d.template_filename?.toLowerCase().includes(q)
  );
});

function openEditor(docId) {
  router.push(`/editor/${docId}`);
}
</script>
