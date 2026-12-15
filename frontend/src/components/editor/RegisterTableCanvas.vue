<template>
  <div>
    <!-- Optional Header Subline matching specific templates -->
    <div v-if="docId === 'ff-554'" style="font-weight: 700; font-size: 12px; margin: 10px 0 8px;">
      List of Incomplete and Pending Calls downloaded from intranet
    </div>
    <div v-else-if="docId === 'ff-555'" style="font-weight: 700; font-size: 12px; margin: 10px 0 8px;">
      List of Completed Mechanical Maintenance Calls downloaded from intranet
    </div>
    <div v-else-if="docId === 'ff-552'" style="font-weight: 700; font-size: 12px; margin: 10px 0 8px;">
      List of Incomplete and Pending Calls downloaded from intranet
    </div>
    <div v-else-if="docId === 'ff-556' || docId === 'ff-569'" style="font-size: 13px; margin: 10px 0 10px;">
      Record of Annual Maintenance Contracts made during the financial year -
      <input type="text" v-model="content.financial_year" class="inline-field" style="width: 130px; font-weight: 700;" />
    </div>
    <div v-else-if="docId === 'ff-570'" style="text-align: center; font-weight: 700; font-size: 14px; margin: 10px 0 10px;">
      Record of filling of Diesel in the DG sets
    </div>
    <div v-else-if="docId === 'ff-405'" style="display: flex; justify-content: space-between; margin: 8px 0; font-size: 11.5px; font-weight: 700;">
      <div>Campus Manager : <input type="text" v-model="content.campus_manager" class="inline-field" style="width: 220px;" /></div>
      <div>Month / Year : <input type="text" v-model="content.month_year" class="inline-field" style="width: 130px;" /></div>
    </div>

    <!-- Row Controls (Screen only, hidden in print & DOCX export uses table rows) -->
    <div class="no-print" style="display: flex; justify-content: flex-end; gap: 8px; margin-bottom: 6px;">
      <button type="button" class="btn btn-outline btn-sm" @click="addRow">+ Add Row</button>
    </div>

    <table class="official-iso-table">
      <thead>
        <tr>
          <th v-for="col in columns" :key="col.key" :style="col.width ? { width: col.width } : {}">
            {{ col.label }}
          </th>
          <th class="no-print" style="width: 34px;"></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(rec, index) in rows" :key="index">
          <td v-for="col in columns" :key="col.key" :style="col.center ? 'text-align:center;' : ''">
            <input
              v-if="col.key === 'sr_no'"
              type="text"
              :value="rec.sr_no || index + 1"
              @input="rec.sr_no = $event.target.value"
              class="table-cell-input"
              style="text-align: center;"
            />
            <textarea
              v-else-if="col.multiline"
              v-model="rec[col.key]"
              rows="2"
              class="table-cell-input"
              style="resize: none;"
            ></textarea>
            <input
              v-else
              type="text"
              v-model="rec[col.key]"
              class="table-cell-input"
            />
          </td>
          <td class="no-print" style="text-align: center;">
            <button
              type="button"
              @click="removeRow(index)"
              title="Remove Row"
              style="border:none; background:transparent; color:#dc2626; cursor:pointer; font-weight:700;"
            >×</button>
          </td>
        </tr>
      </tbody>
    </table>

    <!-- Official Footers matching FF 404 & FF 405 templates -->
    <div v-if="docId === 'ff-404' || docId === 'ff-405'" class="register-footer-block">
      <div style="font-size: 10.5px; color: #000; font-style: italic;">
        <span v-if="docId === 'ff-404'">
          Note: This form to be updated at the end of every month. Incomplete work to be carry forward in next month report.
        </span>
        <span v-else>
          Note: Tick mark the completed cleaning activity and fill this form for every day.
        </span>
      </div>
      <div style="text-align: right; margin-top: 14px; font-weight: 700; line-height: 1.3; font-size: 11.5px;">
        Campus Manager<br />
        VIT, Pune
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  docId: { type: String, required: true },
  content: { type: Object, required: true }
});

const schemaMap = {
  'ff-554': [
    { key: 'sr_no', label: 'S. NO.', width: '36px', center: true },
    { key: 'call_no', label: 'CALL NO', width: '74px' },
    { key: 'name', label: 'NAME', width: '78px' },
    { key: 'department', label: 'DEPT', width: '58px' },
    { key: 'room_no', label: 'ROOM NO', width: '54px' },
    { key: 'ext_mobile', label: 'EXT', width: '40px' },
    { key: 'problem_description', label: 'PROBLEM', multiline: true },
    { key: 'call_date', label: 'CALL DATE', width: '66px' },
    { key: 'call_time', label: 'CALL TIME', width: '58px' },
    { key: 'action_status', label: 'ACTION /STATUS', width: '82px', multiline: true },
    { key: 'feedback', label: 'FEEDBACK', width: '72px', multiline: true }
  ],
  'ff-555': [
    { key: 'sr_no', label: 'S. NO.', width: '36px', center: true },
    { key: 'call_no', label: 'CALL NO', width: '76px' },
    { key: 'name', label: 'NAME', width: '82px' },
    { key: 'department', label: 'DEPT', width: '60px' },
    { key: 'room_no', label: 'ROOM NO', width: '56px' },
    { key: 'ext_mobile', label: 'EXT', width: '42px' },
    { key: 'problem_description', label: 'PROBLEM', multiline: true },
    { key: 'call_date', label: 'CALL DATE', width: '66px' },
    { key: 'call_time', label: 'CALL TIME', width: '58px' },
    { key: 'action_detail', label: 'ACTION DETAIL AND FEEDBACK', width: '115px', multiline: true }
  ],
  'ff-556': [
    { key: 'sr_no', label: 'Sr. No.', width: '48px', center: true },
    { key: 'equipment_name', label: 'Name of the Equipment', width: '165px', multiline: true },
    { key: 'amc_party', label: 'AMC Party, address, phone, fax nos. and contact person', multiline: true },
    { key: 'amc_amount', label: 'AMC Amount', width: '95px' },
    { key: 'duration_from_to', label: 'Duration From – to', width: '115px' },
    { key: 'payment_mode_cheque_dated', label: 'Payment mode cheque no. Dated -', width: '140px', multiline: true },
    { key: 'remarks', label: 'Remarks', width: '150px', multiline: true }
  ],
  'ff-569': [
    { key: 'sr_no', label: 'Sr. No.', width: '48px', center: true },
    { key: 'equipment_name', label: 'Name of the Equipment', width: '165px', multiline: true },
    { key: 'amc_party', label: 'AMC Party, address, phone, fax nos. and contact person', multiline: true },
    { key: 'amc_amount', label: 'AMC Amount', width: '95px' },
    { key: 'duration_from_to', label: 'Duration From – to', width: '115px' },
    { key: 'payment_mode_cheque_dated', label: 'Payment mode cheque no. Dated -', width: '140px', multiline: true },
    { key: 'remarks', label: 'Remarks', width: '150px', multiline: true }
  ],
  'ff-404': [
    { key: 'sr_no', label: 'Sr No', width: '42px', center: true },
    { key: 'name', label: 'Name', width: '115px' },
    { key: 'department', label: 'Dept', width: '80px' },
    { key: 'room_no', label: 'Room no', width: '75px' },
    { key: 'civil_work', label: 'Civil work', multiline: true },
    { key: 'requisition_date', label: 'Requisition Date', width: '92px' },
    { key: 'action_status', label: 'Action /Status', width: '125px', multiline: true }
  ],
  'ff-405': [
    { key: 'sr_no', label: 'Sr No', width: '45px', center: true },
    { key: 'area', label: 'Area of Cleaning' },
    { key: 'time_1', label: 'Cleaning Time', width: '125px' },
    { key: 'time_2', label: 'Cleaning Time', width: '125px' },
    { key: 'time_3', label: 'Cleaning Time', width: '125px' }
  ],
  'ff-552': [
    { key: 'call_no', label: 'CALL NO', width: '72px' },
    { key: 'allotted_to', label: 'Allotted To', width: '80px' },
    { key: 'name', label: 'NAME', width: '80px' },
    { key: 'department', label: 'DEPT', width: '58px' },
    { key: 'room_no', label: 'ROOM NO', width: '56px' },
    { key: 'ext_mobile', label: 'EXT', width: '42px' },
    { key: 'problem_description', label: 'PROBLEM', multiline: true },
    { key: 'call_date', label: 'CALL DATE', width: '68px' },
    { key: 'call_time', label: 'CALL TIME', width: '60px' },
    { key: 'action_status', label: 'ACTION /STATUS', width: '95px', multiline: true }
  ],
  'ff-570': [
    { key: 'sr_no', label: 'Sr. No.', width: '55px', center: true },
    { key: 'date', label: 'Date', width: '130px' },
    { key: 'liters', label: 'Liters', width: '130px' },
    { key: 'dg1', label: 'DG1 (200 KVA)', width: '160px' },
    { key: 'storage_tank', label: 'Storage Tank', width: '160px' },
    { key: 'signature', label: 'Signature' }
  ]
};

const columns = computed(() => schemaMap[props.docId] || []);

const rows = computed(() => {
  if (!Array.isArray(props.content.records)) {
    props.content.records = [];
  }
  return props.content.records;
});

function addRow() {
  const blank = {};
  columns.value.forEach(c => {
    blank[c.key] = c.key === 'sr_no' ? rows.value.length + 1 : '';
  });
  props.content.records.push(blank);
}

function removeRow(index) {
  props.content.records.splice(index, 1);
}
</script>
