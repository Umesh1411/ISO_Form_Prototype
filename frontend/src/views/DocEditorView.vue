<template>
  <div class="editor-page-container">
    <Breadcrumb
      :items="[
        { label: deptDisplayName, to: `/department/${deptId}` },
        { label: `${docData?.form_number || 'Document'} Word Editor` }
      ]"
      :show-search="false"
      class="no-print"
    />

    <!-- Institutional Hierarchy Workflow Bar (For Hierarchical Forms: FF 401, 402, 403, 560, 565, 571) -->
    <div v-if="hasHierarchy" class="hierarchy-workflow-card no-print">
      <div class="hierarchy-top-row">
        <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
          <span style="font-weight:700; font-size:13px; color:#1e293b;">
            🏛️ Institutional Approval Hierarchy:
          </span>
          <span :class="['stage-badge', getStageBadgeClass()]">
            ● Stage: {{ getStageLabel() }}
          </span>
        </div>

        <div class="desk-switcher-group">
          <span style="font-size:12px; color:#64748b; font-weight:600; margin-right:4px;">Active Desk:</span>
          <button
            :class="['desk-btn', activeDesk === 'faculty' ? 'desk-btn-active' : '']"
            @click="switchDesk('faculty')"
          >
            👤 {{ stepLabels[0] }}
          </button>
          <button
            :class="['desk-btn', activeDesk === 'hod' ? 'desk-btn-active' : '']"
            @click="switchDesk('hod')"
          >
            👨‍🏫 {{ stepLabels[1] }}
          </button>
          <button
            v-if="hasThirdStep"
            :class="['desk-btn', activeDesk === 'director' ? 'desk-btn-active' : '']"
            @click="switchDesk('director')"
          >
            🏛️ {{ stepLabels[2] }}
          </button>
        </div>
      </div>

      <div class="hierarchy-action-bar">
        <div class="hierarchy-progress-steps">
          <div :class="['step-item', isStepPassed(1) ? 'step-done' : (currentStep === 1 ? 'step-current' : '')]">
            <span class="step-num">1</span>
            <span>{{ stepLabels[0] }} (Prof. Vijay Marathe)</span>
          </div>
          <span class="step-arrow">➔</span>
          <div :class="['step-item', isStepPassed(2) ? 'step-done' : (currentStep === 2 ? 'step-current' : '')]">
            <span class="step-num">2</span>
            <span>{{ stepLabels[1] }}</span>
          </div>
          <template v-if="hasThirdStep">
            <span class="step-arrow">➔</span>
            <div :class="['step-item', isStepPassed(3) ? 'step-done' : (currentStep === 3 ? 'step-current' : '')]">
              <span class="step-num">3</span>
              <span>{{ stepLabels[2] }}</span>
            </div>
          </template>
        </div>

        <div class="hierarchy-buttons">
          <button
            v-if="currentStep === 1 && activeDesk === 'faculty'"
            class="btn btn-primary btn-sm"
            @click="submitToHod"
          >
            Forward to {{ stepLabels[1] }} ➔
          </button>
          <button
            v-else-if="currentStep === 2 && activeDesk === 'hod' && hasThirdStep"
            class="btn btn-primary btn-sm"
            style="background:#0284c7; border-color:#0284c7;"
            @click="submitToDirector"
          >
            Approve &amp; Forward to {{ stepLabels[2] }} ➔
          </button>
          <button
            v-else-if="(currentStep === 2 && activeDesk === 'hod' && !hasThirdStep) || (currentStep === 3 && activeDesk === 'director')"
            class="btn btn-primary btn-sm"
            style="background:#16a34a; border-color:#16a34a;"
            @click="finalizeApproval"
          >
            Grant Final Sanction &amp; Sign ✓
          </button>
          <button
            v-if="currentStep > 1"
            class="btn btn-outline btn-sm"
            style="color:#64748b; border-color:#cbd5e1;"
            @click="resetWorkflow"
          >
            ↺ Reset Workflow
          </button>
        </div>
      </div>
    </div>

    <!-- Main Integrated Word Editor Toolbar (Hidden on Print) -->
    <div class="doc-toolbar-card no-print">
      <div class="toolbar-row-top">
        <div style="display:flex; align-items:center; gap:12px;">
          <router-link :to="`/department/${deptId}`" class="btn btn-secondary btn-sm">
            ← Back
          </router-link>
          <div>
            <div style="font-size:14.5px; font-weight:800; color:#0f172a;">
              {{ docData?.form_number }} — {{ docTitle }}
            </div>
            <div style="font-size:11px; color:#64748b; margin-top:2px;">
              Department: <strong>{{ deptDisplayName }}</strong> (Auto-Fetched) | Logged-in Faculty: <strong>Prof. Vijay Marathe</strong> (Auto-Filled)
            </div>
          </div>
        </div>

        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <span v-if="saving" style="font-size:12px; color:#d97706;">⏳ Saving...</span>
          <span v-else-if="downloading" style="font-size:12px; color:#2563eb;">⏳ Exporting DOCX...</span>
          <span v-else style="font-size:12px; color:#16a34a;">✓ Ready</span>

          <button class="btn btn-primary btn-sm" @click="saveDocument" :disabled="saving || downloading">
            💾 Save Document
          </button>

          <button class="btn btn-outline btn-sm" @click="downloadDocx" :disabled="saving || downloading" title="Download exact-template Word (.docx)">
            📥 Download DOCX
          </button>

          <button class="btn btn-outline btn-sm" @click="printDocument" title="Print document cleanly with watermark and exact outlines">
            🖨️ Print
          </button>
        </div>
      </div>
    </div>

    <!-- Document Paper Canvas Wrapper -->
    <div class="doc-canvas-wrapper">
      <div
        v-if="docData"
        :class="['a4-document-paper', isLandscape ? 'a4-landscape' : 'a4-portrait']"
      >
        <!-- Official Institutional Watermark Overlay -->
        <div class="watermark-overlay" aria-hidden="true">
          <img src="/vit_watermark.png" alt="VIT Watermark" class="watermark-img" />
        </div>

        <!-- Document Content Layer (Exact Word Template Layout) -->
        <div class="doc-content-layer">
          <!-- Official VIT Header Line -->
          <div class="doc-header-line">
            <span class="inst-heading">Vishwakarma Institute of Technology</span>
            <span class="rev-heading">{{ docData.revision_info }}</span>
          </div>

          <!-- Official Title & FF No. Line -->
          <div class="doc-title-line">
            <span class="title-text">Title : {{ docData.title }}</span>
            <span class="ff-text">FF No. {{ docData.form_number.replace('FF ', '') }}</span>
          </div>

          <!-- Civil Requisition & Completion Certificates -->
          <CivilFormsCanvas
            v-if="docId === 'ff-401' || docId === 'ff-402' || docId === 'ff-403'"
            :doc-id="docId"
            :content="content"
            :active-desk="activeDesk"
            :is-faculty-editable="isFacultyEditable"
            :is-hod-editable="isHodEditable"
            :is-director-editable="isDirectorEditable"
          />

          <!-- Mechanical & Electrical Call Registration Forms -->
          <CallRegistrationCanvas
            v-else-if="docId === 'ff-553' || docId === 'ff-551'"
            :doc-id="docId"
            :content="content"
          />

          <!-- Tabular Registers across Mechanical, Civil, Electrical -->
          <RegisterTableCanvas
            v-else-if="isRegisterTable"
            :doc-id="docId"
            :content="content"
          />

          <!-- Specialized Electrical Requisition & DG Matrix Forms -->
          <ElectricalSpecialCanvas
            v-else
            :doc-id="docId"
            :content="content"
            :is-faculty-editable="isFacultyEditable"
            :is-hod-editable="isHodEditable"
            :is-director-editable="isDirectorEditable"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import Breadcrumb from '../components/Breadcrumb.vue';
import CivilFormsCanvas from '../components/editor/CivilFormsCanvas.vue';
import CallRegistrationCanvas from '../components/editor/CallRegistrationCanvas.vue';
import RegisterTableCanvas from '../components/editor/RegisterTableCanvas.vue';
import ElectricalSpecialCanvas from '../components/editor/ElectricalSpecialCanvas.vue';
import { api } from '../services/api.js';
import { FALLBACK_DOCUMENTS } from '../services/formsFallback.js';

const route = useRoute();
const docId = computed(() => route.params.docId);

const docData = ref(null);
const docTitle = ref('');
const content = ref({});
const saving = ref(false);
const downloading = ref(false);
const activeDesk = ref('faculty');

const registerIds = ['ff-554', 'ff-555', 'ff-556', 'ff-404', 'ff-405', 'ff-552', 'ff-569', 'ff-570'];
const hierarchicalIds = ['ff-401', 'ff-402', 'ff-403', 'ff-560', 'ff-565', 'ff-571'];
const landscapeIds = ['ff-556', 'ff-568', 'ff-569', 'ff-570'];

const isRegisterTable = computed(() => registerIds.includes(docId.value));
const hasHierarchy = computed(() => hierarchicalIds.includes(docId.value));
const hasThirdStep = computed(() => docId.value !== 'ff-560');
const isLandscape = computed(() => landscapeIds.includes(docId.value));

const deptId = computed(() => docData.value?.department_id || 'mechanical');
const deptDisplayName = computed(() => docData.value?.department || 'Maintenance Department');

const stepLabels = computed(() => {
  if (docId.value === 'ff-560') {
    return ['Faculty Desk', 'Electrical Section'];
  }
  if (docId.value === 'ff-565') {
    return ['Generator In-charge', 'HOD Electrical', 'Registrar Desk'];
  }
  if (docId.value === 'ff-571') {
    return ['Faculty Desk', 'HOD & Electrical Incharge', 'Director Desk'];
  }
  return ['Faculty Desk', 'HOD Desk', 'Director / Dean Desk'];
});

const currentStep = computed(() => {
  const stage = content.value.workflow_stage || 'DRAFT';
  if (stage === 'DRAFT' || stage === 'FACULTY_DRAFT') return 1;
  if (stage === 'HOD_REVIEW' || stage === 'COORDINATOR_REVIEW') return 2;
  if (stage === 'DIRECTOR_SANCTION' || stage === 'DEAN_REVIEW') return 3;
  if (stage === 'APPROVED' || stage === 'SANCTIONED') return 4;
  return 1;
});

const isFacultyEditable = computed(() => !hasHierarchy.value || (activeDesk.value === 'faculty' && currentStep.value === 1));
const isHodEditable = computed(() => !hasHierarchy.value || (activeDesk.value === 'hod' && currentStep.value === 2));
const isDirectorEditable = computed(() => !hasHierarchy.value || (activeDesk.value === 'director' && currentStep.value === 3));

async function loadDocument() {
  const localDoc = FALLBACK_DOCUMENTS.find(d => d.id === docId.value);
  if (localDoc) {
    docData.value = { ...localDoc };
    docTitle.value = localDoc.title;
    content.value = JSON.parse(JSON.stringify(localDoc.content || {}));
    autoFillIdentityFields();
    syncActiveDeskToStage();
  }
  try {
    const res = await api.getDocumentById(docId.value);
    if (res.success && res.data) {
      docData.value = res.data;
      docTitle.value = res.data.title;
      content.value = res.data.content || {};
      autoFillIdentityFields();
      syncActiveDeskToStage();
    }
  } catch (err) {
    console.warn('Loaded fallback template (backend offline):', err.message);
  }
}

onMounted(loadDocument);
watch(docId, loadDocument);

function syncActiveDeskToStage() {
  if (!hasHierarchy.value) return;
  if (currentStep.value === 2) activeDesk.value = 'hod';
  else if (currentStep.value === 3) activeDesk.value = 'director';
  else activeDesk.value = 'faculty';
}

function autoFillIdentityFields() {
  const faculty = 'Prof. Vijay Marathe';
  const dept = docData.value?.department || 'Maintenance Department';
  const hodName = deptId.value === 'electrical' ? 'Dr. S. M. Shinde' : 'Dr. V. S. Deshpande';
  const directorName = 'Dr. Rajesh Jalnekar';

  if (docId.value === 'ff-401' || docId.value === 'ff-403') {
    if (!content.value.proposing_department) content.value.proposing_department = dept;
    if (!content.value.contact_person) content.value.contact_person = faculty;
    if (!content.value.signature_contact) content.value.signature_contact = faculty;
    if (!content.value.signature_hod) content.value.signature_hod = hodName;
    if (!content.value.signature_hod_civil) content.value.signature_hod_civil = `${hodName} (HOD Civil)`;
    if (!content.value.signature_director) content.value.signature_director = `${directorName} (Director VIT)`;
  } else if (docId.value === 'ff-402') {
    if (!content.value.department_executed) content.value.department_executed = dept;
    if (!content.value.name_coordinator) content.value.name_coordinator = `${faculty} (Work Coordinator)`;
    if (!content.value.signature_coordinator) content.value.signature_coordinator = faculty;
    if (!content.value.name_staff) content.value.name_staff = `${hodName} (HOD / Concerned Dept)`;
    if (!content.value.signature_staff) content.value.signature_staff = hodName;
    if (!content.value.name_bract) content.value.name_bract = 'Er. Sandeep Patil (BRACT Representative)';
    if (!content.value.signature_bract) content.value.signature_bract = 'Er. Sandeep Patil';
  } else if (docId.value === 'ff-553' || docId.value === 'ff-551') {
    if (!content.value.department) content.value.department = dept;
    if (!content.value.name) content.value.name = faculty;
  } else if (docId.value === 'ff-560') {
    if (!content.value.staff_name) content.value.staff_name = faculty;
  } else if (docId.value === 'ff-571') {
    if (!content.value.contact_person) content.value.contact_person = faculty;
    if (!content.value.signature_contact) content.value.signature_contact = faculty;
    if (!content.value.signature_hod) content.value.signature_hod = `${hodName} (HOD)`;
  }
}

function switchDesk(desk) {
  activeDesk.value = desk;
}

function getStageLabel() {
  if (currentStep.value === 1) return `${stepLabels.value[0]} Draft`;
  if (currentStep.value === 2) return `${stepLabels.value[1]} Review`;
  if (currentStep.value === 3) return `${stepLabels.value[2]} Sanction`;
  return 'Final Approved & Sanctioned';
}

function getStageBadgeClass() {
  if (currentStep.value === 1) return 'stage-faculty';
  if (currentStep.value === 2) return 'stage-hod';
  if (currentStep.value === 3) return 'stage-director';
  return 'stage-approved';
}

function isStepPassed(stepNumber) {
  return currentStep.value > stepNumber;
}

async function submitToHod() {
  content.value.workflow_stage = 'HOD_REVIEW';
  activeDesk.value = 'hod';
  await saveDocument();
}

async function submitToDirector() {
  content.value.workflow_stage = 'DIRECTOR_SANCTION';
  activeDesk.value = 'director';
  await saveDocument();
}

async function finalizeApproval() {
  content.value.workflow_stage = 'APPROVED';
  await saveDocument();
}

async function resetWorkflow() {
  content.value.workflow_stage = 'DRAFT';
  activeDesk.value = 'faculty';
  await saveDocument();
}

async function saveDocument() {
  saving.value = true;
  try {
    await api.updateDocument(docId.value, {
      title: docTitle.value,
      content: content.value
    });
  } catch (err) {
    alert(`Save error: ${err.message}`);
  } finally {
    saving.value = false;
  }
}

async function downloadDocx() {
  await saveDocument();
  downloading.value = true;
  try {
    const fallback = `${(docData.value?.form_number || docId.value).replace(/\s+/g, '_')}.docx`;
    await api.downloadDocumentDocx(docId.value, fallback);
  } catch (err) {
    alert(`Download DOCX error: ${err.message}`);
  } finally {
    downloading.value = false;
  }
}

function printDocument() {
  window.print();
}
</script>
