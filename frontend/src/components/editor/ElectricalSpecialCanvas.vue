<template>
  <!-- FF 558: Information for Load on UPS -->
  <div v-if="docId === 'ff-558'">
    <div class="doc-row" style="margin-top: 12px;">
      <span>Sub: Load on UPS</span>
      <span style="margin-left: auto;">Date: </span>
      <input type="text" v-model="content.date" class="inline-field" style="width: 120px;" />
    </div>

    <div class="doc-row" style="margin-top: 10px;">
      <span>I am submitting below the load connected on UPS supply for A.Y. </span>
      <input type="text" v-model="content.academic_year" class="inline-field" style="width: 110px; font-weight: 700;" />
    </div>

    <div class="doc-row" style="margin-top: 10px;">
      <span>Name of Department : </span>
      <input type="text" v-model="content.department" class="inline-field" style="flex: 1;" />
    </div>

    <div class="no-print" style="display:flex; justify-content:flex-end; margin: 8px 0 4px;">
      <button type="button" class="btn btn-outline btn-sm" @click="addUpsRow">+ Add Room</button>
    </div>

    <table class="official-iso-table" style="margin-top: 8px;">
      <thead>
        <tr>
          <th>Room No</th>
          <th style="width: 180px;">Number of Computer</th>
          <th style="width: 180px;">Number of Printers</th>
          <th class="no-print" style="width: 34px;"></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(rec, idx) in content.records" :key="idx">
          <td><input type="text" v-model="rec.room_no" class="table-cell-input" /></td>
          <td><input type="text" v-model="rec.computers" class="table-cell-input" style="text-align:center;" /></td>
          <td><input type="text" v-model="rec.printers" class="table-cell-input" style="text-align:center;" /></td>
          <td class="no-print" style="text-align:center;">
            <button type="button" @click="content.records.splice(idx, 1)" style="border:none; background:transparent; color:#dc2626; cursor:pointer;">×</button>
          </td>
        </tr>
      </tbody>
    </table>

    <p style="font-size: 11px; margin-top: 14px; line-height: 1.4;">
      In case any additional load needs to be connected in this room, I will apply to electrical Section for additional load in the prescribed ISO format .
    </p>

    <div style="margin-top: 18px; font-size: 11.5px; line-height: 1.5;">
      <div>To,</div>
      <div style="display:flex; justify-content:space-between;">
        <span>Electrical Maintenance Section</span>
        <span>Through,</span>
      </div>
      <div>Departmental Member,</div>
      <div>Electrical Maintenance Committee.</div>
    </div>
  </div>

  <!-- FF 560: Requirement of new UPS connection (2-desk hierarchy) -->
  <div v-else-if="docId === 'ff-560'">
    <div style="text-align:center; font-weight:700; font-size:13.5px; margin: 14px 0 10px;">
      Requirement of new UPS connection
    </div>

    <div :class="['doc-outline-box', !isFacultyEditable ? 'section-locked' : '']">
      <div v-if="!isFacultyEditable" class="lock-indicator-pill no-print">
        🔒 Section Locked (Applicant Faculty Stage)
      </div>

      <div class="doc-row">
        <span>Date: </span>
        <input type="text" v-model="content.date" :disabled="!isFacultyEditable" class="inline-field" style="width: 130px;" />
      </div>

      <div style="margin-top: 10px; font-size: 11.5px;">
        <div>To,</div>
        <div>The Section Incharge Electrical Maintenance</div>
      </div>

      <div style="margin-top: 12px; font-weight: 700; font-size: 12px;">Sub: Application for new UPS Supply</div>
      <div style="margin-top: 6px; font-size: 11.5px;">We require UPS supply in the following room.</div>

      <div class="doc-row" style="margin-top: 12px; flex-wrap: wrap; gap: 8px;">
        <span>Name of staff in charge: </span>
        <input type="text" v-model="content.staff_name" :disabled="!isFacultyEditable" class="inline-field" style="flex: 1; min-width: 150px;" />
        <span>Room No.: </span>
        <input type="text" v-model="content.room_no" :disabled="!isFacultyEditable" class="inline-field" style="width: 90px;" />
        <span>Phone Number: </span>
        <input type="text" v-model="content.phone_number" :disabled="!isFacultyEditable" class="inline-field" style="width: 110px;" />
      </div>

      <div style="margin-top: 14px; font-weight: 700; font-size: 11.5px;">Load Description :</div>
      <textarea
        v-model="content.load_description"
        :disabled="!isFacultyEditable"
        rows="5"
        class="box-textarea-field"
        style="margin-top: 6px;"
      ></textarea>
    </div>

    <div :class="['doc-vertical-table-box', !isHodEditable ? 'section-locked' : '']" style="margin-top: 16px;">
      <div v-if="!isHodEditable" class="lock-indicator-pill no-print">
        🔒 Section Locked (Electrical Maintenance Section Review)
      </div>
      <div style="font-weight: 700; font-size: 11.5px;">Remark From Electrical Maintenance Section :</div>
      <textarea
        v-model="content.remarks_electrical"
        :disabled="!isHodEditable"
        rows="3"
        class="box-textarea-field"
        style="margin-top: 6px;"
      ></textarea>
    </div>
  </div>

  <!-- FF 565: Diesel Requisition Form for DG sets (3-desk hierarchy) -->
  <div v-else-if="docId === 'ff-565'">
    <div style="text-align:center; font-weight:700; font-size:14px; margin: 14px 0 12px;">
      Diesel Requisition Form for DG sets
    </div>

    <div :class="['doc-outline-box', !isFacultyEditable ? 'section-locked' : '']">
      <div v-if="!isFacultyEditable" class="lock-indicator-pill no-print">
        🔒 Requisition Section Locked (Generator In-charge Stage)
      </div>

      <div class="doc-row">
        <span>To,</span>
        <span style="margin-left: auto;">Date - </span>
        <input type="text" v-model="content.requisition_date" :disabled="!isFacultyEditable" class="inline-field" style="width: 110px;" />
      </div>
      <div style="font-size: 11.5px; line-height: 1.4;">
        <div>The Registrar,</div>
        <div>Vishwakarma Institute of Technology, Pune.</div>
      </div>

      <div style="margin-top: 12px; font-size: 12px;">
        <strong>Subject</strong> – Diesel Requirement for the DG sets.
      </div>

      <table class="official-iso-table" style="margin-top: 14px;">
        <thead>
          <tr>
            <th>Quantity demanded</th>
            <th>Target date</th>
            <th>Quantity received</th>
            <th>Delivery date</th>
            <th>Remarks if any</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(rec, idx) in content.records" :key="idx">
            <td><input type="text" v-model="rec.quantity_demanded" :disabled="!isFacultyEditable" class="table-cell-input" /></td>
            <td><input type="text" v-model="rec.target_date" :disabled="!isFacultyEditable" class="table-cell-input" /></td>
            <td><input type="text" v-model="rec.quantity_received" :disabled="!isHodEditable" class="table-cell-input" /></td>
            <td><input type="text" v-model="rec.delivery_date" :disabled="!isHodEditable" class="table-cell-input" /></td>
            <td><input type="text" v-model="rec.remarks" :disabled="!isHodEditable && !isDirectorEditable" class="table-cell-input" /></td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="doc-vertical-table-box" style="margin-top: 16px;">
      <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; font-size: 11.5px;">
        <div>
          <div style="font-weight: 700;">Generator in-charge</div>
          <input type="text" v-model="content.signature_generator_incharge" :disabled="!isFacultyEditable" class="inline-field" style="width: 100%; margin-top: 14px;" />
        </div>
        <div>
          <div style="font-weight: 700;">H.O.D. Electrical</div>
          <input type="text" v-model="content.signature_hod_electrical" :disabled="!isHodEditable" class="inline-field" style="width: 100%; margin-top: 14px;" />
        </div>
        <div>
          <div style="font-weight: 700;">Registrar</div>
          <input type="text" v-model="content.signature_registrar" :disabled="!isDirectorEditable" class="inline-field" style="width: 100%; margin-top: 14px;" />
        </div>
      </div>

      <div class="doc-row" style="margin-top: 12px;">
        <span>Date - </span>
        <input type="text" v-model="content.approval_date" :disabled="!isDirectorEditable" class="inline-field" style="width: 120px;" />
      </div>
    </div>
  </div>

  <!-- FF 568: Complete record of DG usage DG wise (Landscape 12x7 transposed matrix) -->
  <div v-else-if="docId === 'ff-568'">
    <div style="display:flex; justify-content:space-between; align-items:baseline; margin: 10px 0;">
      <span style="font-weight: 700; font-size: 13px;">Complete record of DG usage DG wise</span>
      <span style="font-size: 13px; font-weight: 700;">
        Generator : <input type="text" v-model="content.generator_rating" class="inline-field" style="width: 120px; font-weight: 700;" />
      </span>
    </div>

    <table class="official-iso-table">
      <thead>
        <tr>
          <th style="width: 195px; text-align:left;">Parameter / Reading</th>
          <th v-for="colIdx in 6" :key="colIdx">Log {{ colIdx }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="rowSpec in dgRowSpecs" :key="rowSpec.key">
          <td style="font-weight: 700; background: #f8fafc;">{{ rowSpec.label }}</td>
          <td v-for="(entry, eIdx) in dgEntries" :key="eIdx">
            <input type="text" v-model="entry[rowSpec.key]" class="table-cell-input" />
          </td>
        </tr>
      </tbody>
    </table>
  </div>

  <!-- FF 571: Requisition for New Electrical Wiring (3-desk hierarchy) -->
  <div v-else-if="docId === 'ff-571'">
    <div style="font-weight: 700; font-size: 12px; margin-top: 6px;">N.E.W.</div>
    <div style="text-align: center; font-weight: 700; font-size: 13px;">Vishwakarma Institute Of Technology, Pune – 37.</div>
    <div style="text-align: center; font-weight: 700; font-size: 13px; margin-bottom: 10px;">Requisition for New Electrical Wiring</div>

    <div :class="['doc-outline-box', !isFacultyEditable ? 'section-locked' : '']">
      <div v-if="!isFacultyEditable" class="lock-indicator-pill no-print">
        🔒 Requisition Locked (Applicant Faculty Stage)
      </div>

      <div class="doc-row">
        <span>New Wiring Required for the Dept. of </span>
        <input type="text" v-model="content.department" :disabled="!isFacultyEditable" class="inline-field" style="width: 180px; font-weight: 700;" />
        <span> Engg.</span>
      </div>

      <div class="doc-row" style="margin-top: 8px; flex-wrap: wrap; gap: 6px;">
        <span>Building - </span>
        <input type="text" v-model="content.building" :disabled="!isFacultyEditable" class="inline-field" style="width: 100px;" />
        <span> Room No.- </span>
        <input type="text" v-model="content.room_no" :disabled="!isFacultyEditable" class="inline-field" style="width: 110px;" />
        <span> Date of requisition – </span>
        <input type="text" v-model="content.date_requisition" :disabled="!isFacultyEditable" class="inline-field" style="width: 100px;" />
      </div>

      <div class="doc-row" style="margin-top: 8px;">
        <span>Name of the contact person for the work - </span>
        <input type="text" v-model="content.contact_person" :disabled="!isFacultyEditable" class="inline-field" style="flex: 1;" />
      </div>

      <div class="doc-row" style="margin-top: 8px;">
        <span>His/Her Intercom - </span>
        <input type="text" v-model="content.intercom" :disabled="!isFacultyEditable" class="inline-field" style="width: 130px;" />
        <span style="margin-left: 14px;">Mobile - </span>
        <input type="text" v-model="content.mobile" :disabled="!isFacultyEditable" class="inline-field" style="width: 160px;" />
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; margin-top: 10px;">
        <span style="font-weight: 700; font-size: 11.5px;">Requisition Table –</span>
        <button v-if="isFacultyEditable" type="button" class="btn btn-outline btn-sm no-print" @click="addWiringRow">+ Add Item</button>
      </div>

      <table class="official-iso-table" style="margin-top: 4px;">
        <thead>
          <tr>
            <th style="width: 60px;">Sr. No.</th>
            <th>Details of the work</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(rec, idx) in content.records" :key="idx">
            <td style="text-align: center;">{{ rec.sr_no || idx + 1 }}</td>
            <td><input type="text" v-model="rec.details" :disabled="!isFacultyEditable" class="table-cell-input" /></td>
          </tr>
        </tbody>
      </table>
    </div>

    <div :class="['doc-vertical-table-box', !isHodEditable ? 'section-locked' : '']" style="margin-top: 10px;">
      <div v-if="!isHodEditable" class="lock-indicator-pill no-print">
        🔒 Section Locked (HOD &amp; Electrical Incharge Review)
      </div>

      <div class="doc-row">
        <span><strong>Total Expenses of the work :</strong> </span>
        <input type="text" v-model="content.total_expenses" :disabled="!isHodEditable" class="inline-field" style="flex: 1;" />
      </div>

      <div class="doc-row" style="margin-top: 8px;">
        <span>Comments of Electrical Maintenance Incharge : </span>
        <select v-model="content.recommended_status" :disabled="!isHodEditable" class="inline-field" style="width: 200px; font-weight: 700;">
          <option value="Recommended">Recommended</option>
          <option value="Not Recommended">Not Recommended</option>
        </select>
      </div>
      <textarea v-model="content.comments_electrical" :disabled="!isHodEditable" rows="2" class="box-textarea-field" style="margin-top: 4px;"></textarea>

      <div class="doc-row" style="margin-top: 10px;">
        <span>Signature of the contact person : </span>
        <input type="text" v-model="content.signature_contact" :disabled="!isFacultyEditable" class="inline-field" style="width: 170px;" />
        <span style="margin-left: auto;">Signature of Head of Dept : </span>
        <input type="text" v-model="content.signature_hod" :disabled="!isHodEditable" class="inline-field" style="width: 170px;" />
      </div>

      <div class="doc-row" style="margin-top: 6px;">
        <span>Date - </span>
        <input type="text" v-model="content.date_contact" :disabled="!isFacultyEditable" class="inline-field" style="width: 100px;" />
        <span style="margin-left: auto;">Date - </span>
        <input type="text" v-model="content.date_hod" :disabled="!isHodEditable" class="inline-field" style="width: 100px;" />
      </div>
    </div>

    <div :class="['doc-vertical-table-box', !isDirectorEditable ? 'section-locked' : '']" style="margin-top: 10px;">
      <div v-if="!isDirectorEditable" class="lock-indicator-pill no-print">
        🔒 Section Locked (Director Approval Stage)
      </div>

      <div class="doc-row">
        <span>Signature of contact person after Completion of work : </span>
        <input type="text" v-model="content.signature_completion" :disabled="!isDirectorEditable" class="inline-field" style="flex: 1;" />
      </div>

      <div class="doc-row" style="margin-top: 8px;">
        <span><strong>Approval by Director :</strong> </span>
        <input type="text" v-model="content.director_approval" :disabled="!isDirectorEditable" class="inline-field" style="flex: 1;" />
      </div>

      <div class="doc-row" style="margin-top: 6px;">
        <span>Date – </span>
        <input type="text" v-model="content.date_director" :disabled="!isDirectorEditable" class="inline-field" style="width: 120px;" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  docId: { type: String, required: true },
  content: { type: Object, required: true },
  isFacultyEditable: { type: Boolean, default: true },
  isHodEditable: { type: Boolean, default: true },
  isDirectorEditable: { type: Boolean, default: true }
});

const dgRowSpecs = [
  { key: 'date', label: 'Date' },
  { key: 'operator_on', label: 'Name & Signature of Operator' },
  { key: 'gen_on_timing', label: 'Gen On Timing' },
  { key: 'kwh_on', label: 'Kwh meter reading' },
  { key: 'run_hours_on', label: 'Engine run Hours' },
  { key: 'operator_off', label: 'Name & Signature of Operator' },
  { key: 'gen_off_timing', label: 'Gen OFF Timing' },
  { key: 'kwh_off', label: 'Kwh meter reading' },
  { key: 'run_hours_off', label: 'Engine run Hours' },
  { key: 'reason', label: 'Reason' },
  { key: 'remark', label: 'Remark' }
];

const dgEntries = computed(() => {
  if (!Array.isArray(props.content.entries)) {
    props.content.entries = [];
  }
  while (props.content.entries.length < 6) {
    props.content.entries.push({});
  }
  return props.content.entries.slice(0, 6);
});

function addUpsRow() {
  if (!Array.isArray(props.content.records)) props.content.records = [];
  props.content.records.push({ room_no: '', computers: '', printers: '' });
}

function addWiringRow() {
  if (!Array.isArray(props.content.records)) props.content.records = [];
  props.content.records.push({ sr_no: props.content.records.length + 1, details: '' });
}
</script>
