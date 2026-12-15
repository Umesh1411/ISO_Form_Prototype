<template>
  <!-- FF 401: Requisition for Civil Repair / Maintenance & New Work -->
  <div v-if="docId === 'ff-401'">
    <p class="doc-instructions-para">
      Instructions: (1)Kindly furnish brief description of the work. (2)Please fill separate         FF 401for each category of work: Painting, Furniture/carpentry, Fabrication/aluminum partition, Civil work (3)Please attach separate sheet for each room/laboratory and give  enough description/details of the  requirements with  sketch/drawing.
    </p>

    <div :class="['doc-outline-box', !isFacultyEditable ? 'section-locked' : '']">
      <div v-if="!isFacultyEditable" class="lock-indicator-pill no-print">
        🔒 Section Locked (Filled by Faculty: Prof. Vijay Marathe)
      </div>

      <div class="box-title-center">Summary  of Proposed Work</div>

      <div class="doc-row" style="margin-top: 8px;">
        <span>Proposing Department : </span>
        <input type="text" v-model="content.proposing_department" :disabled="!isFacultyEditable" class="inline-field" style="flex: 1;" />
        <span style="margin-left: 14px;">Contact Person : </span>
        <input type="text" v-model="content.contact_person" :disabled="!isFacultyEditable" class="inline-field" style="flex: 1;" />
      </div>

      <div class="doc-row" style="margin-top: 6px;">
        <span>Extension No. : </span>
        <input type="text" v-model="content.extension_no" :disabled="!isFacultyEditable" class="inline-field" style="width: 140px;" />
      </div>

      <div class="doc-row" style="margin-top: 6px; flex-wrap: wrap; gap: 4px;">
        <span>Place of  work :         <strong>Building</strong> - </span>
        <input type="text" v-model="content.building" :disabled="!isFacultyEditable" class="inline-field" style="width: 100px;" />
        <span><strong>; Floor</strong> - </span>
        <input type="text" v-model="content.floor" :disabled="!isFacultyEditable" class="inline-field" style="width: 80px;" />
        <span><strong>; Room/ Lab. Number</strong> - </span>
        <input type="text" v-model="content.room_lab" :disabled="!isFacultyEditable" class="inline-field" style="width: 170px;" />
      </div>

      <div class="doc-row" style="margin-top: 10px;">
        <span><strong>Date :</strong> </span>
        <input type="text" v-model="content.date" :disabled="!isFacultyEditable" class="inline-field" style="width: 95px;" />
        <span style="margin-left: auto;"><strong>Signature of the contact person :</strong> </span>
        <input type="text" v-model="content.signature_contact" :disabled="!isFacultyEditable" class="inline-field" style="width: 190px;" />
      </div>

      <div class="box-inner-divider"></div>

      <div class="doc-row" style="margin-top: 4px;">
        <span><strong>Remarks by H.O.D.</strong> (if any) : </span>
      </div>
      <textarea
        v-model="content.remarks_hod"
        :disabled="!isHodEditable"
        rows="2"
        class="box-textarea-field"
        placeholder="HOD remarks entered during HOD Desk stage..."
      ></textarea>

      <div class="doc-row" style="margin-top: 8px;">
        <span><strong>Date :</strong> </span>
        <input type="text" v-model="content.date_hod" :disabled="!isHodEditable" class="inline-field" style="width: 95px;" />
        <span style="margin-left: auto;"><strong>Signature of Head of Department :</strong> </span>
        <input type="text" v-model="content.signature_hod" :disabled="!isHodEditable" class="inline-field" style="width: 200px;" />
      </div>
    </div>

    <!-- Section 2: Civil Maintenance HOD -->
    <div :class="['doc-vertical-table-box', !isHodEditable ? 'section-locked' : '']" style="margin-top: 12px;">
      <div v-if="!isHodEditable" class="lock-indicator-pill no-print">
        🔒 Section Locked (Accessible at HOD Desk: Dr. V. S. Deshpande)
      </div>

      <div class="table-box-header">For  the  use  of  Department  of  Civil Maintenance </div>

      <div class="doc-row" style="margin-top: 8px;">
        <span>Received on : </span>
        <input type="text" v-model="content.received_on" :disabled="!isHodEditable" class="inline-field" style="width: 95px;" />
        <span style="margin-left: auto;">Inward number : </span>
        <input type="text" v-model="content.inward_number" :disabled="!isHodEditable" class="inline-field" style="width: 150px;" />
      </div>

      <div style="margin-top: 8px; font-weight: 700; font-size: 11.5px;">Comments by HOD Civil Maintenance:</div>
      <textarea
        v-model="content.comments_hod_civil"
        :disabled="!isHodEditable"
        rows="2"
        class="box-textarea-field"
        style="margin-top: 4px;"
        placeholder="Civil inspection comments..."
      ></textarea>

      <div class="doc-row" style="margin-top: 10px; justify-content: flex-end;">
        <span><strong>Signature of HOD(Civil Maintenance) :</strong> </span>
        <input type="text" v-model="content.signature_hod_civil" :disabled="!isHodEditable" class="inline-field" style="width: 220px;" />
      </div>
    </div>

    <!-- Section 3: Director's Approval -->
    <div :class="['doc-vertical-table-box', !isDirectorEditable ? 'section-locked' : '']" style="margin-top: 12px;">
      <div v-if="!isDirectorEditable" class="lock-indicator-pill no-print">
        🔒 Section Locked (Accessible at Director / Dean Desk: Dr. Rajesh Jalnekar)
      </div>

      <div class="table-box-header">Director’s Approval <span style="font-weight: 400;">(with comments, if any):</span></div>

      <textarea
        v-model="content.director_approval"
        :disabled="!isDirectorEditable"
        rows="3"
        class="box-textarea-field"
        style="margin-top: 6px;"
        placeholder="Institutional sanction remarks..."
      ></textarea>

      <div class="doc-row" style="margin-top: 10px;">
        <span><strong>Date:</strong> </span>
        <input type="text" v-model="content.date_director" :disabled="!isDirectorEditable" class="inline-field" style="width: 100px;" />
        <span style="margin-left: auto;"><strong>Director :</strong> </span>
        <input type="text" v-model="content.signature_director" :disabled="!isDirectorEditable" class="inline-field" style="width: 220px;" />
      </div>
    </div>
  </div>

  <!-- FF 402: Completion Certificate for Civil Work -->
  <div v-else-if="docId === 'ff-402'">
    <div class="doc-outline-box" style="margin-top: 14px;">
      <div class="doc-row">
        <span><strong>Inward Number :</strong> </span>
        <input type="text" v-model="content.inward_number" :disabled="activeDesk !== 'faculty' && activeDesk !== 'hod'" class="inline-field" style="width: 220px;" />
      </div>

      <div class="doc-row" style="margin-top: 10px;">
        <span>Department for which work is executed: </span>
        <input type="text" v-model="content.department_executed" :disabled="activeDesk !== 'faculty' && activeDesk !== 'hod'" class="inline-field" style="flex: 1;" />
      </div>

      <div class="doc-row" style="margin-top: 10px; flex-wrap: wrap; gap: 4px;">
        <span>Place of  work :         <strong>Building</strong> - </span>
        <input type="text" v-model="content.building" :disabled="activeDesk !== 'faculty' && activeDesk !== 'hod'" class="inline-field" style="width: 100px;" />
        <span><strong>; Floor</strong> - </span>
        <input type="text" v-model="content.floor" :disabled="activeDesk !== 'faculty' && activeDesk !== 'hod'" class="inline-field" style="width: 80px;" />
        <span><strong>; Room/ Lab. Number</strong> - </span>
        <input type="text" v-model="content.room_lab" :disabled="activeDesk !== 'faculty' && activeDesk !== 'hod'" class="inline-field" style="flex: 1;" />
      </div>

      <div style="margin-top: 10px; font-weight: 700;">Brief description of  the work:</div>
      <textarea v-model="content.brief_description" :disabled="activeDesk !== 'faculty' && activeDesk !== 'hod'" rows="3" class="box-textarea-field" style="margin-top: 4px;"></textarea>

      <div class="doc-row" style="margin-top: 10px; flex-wrap: wrap; gap: 6px;">
        <span><strong>Date of Approval of Work :</strong> </span>
        <input type="text" v-model="content.date_approval" :disabled="activeDesk !== 'faculty' && activeDesk !== 'hod'" class="inline-field" style="width: 90px;" />
        <span> , <strong>Date of Commencement:</strong> </span>
        <input type="text" v-model="content.date_commencement" :disabled="activeDesk !== 'faculty' && activeDesk !== 'hod'" class="inline-field" style="width: 90px;" />
      </div>

      <div class="doc-row" style="margin-top: 8px;">
        <span><strong>Date of Completion of work :</strong> </span>
        <input type="text" v-model="content.date_completion" :disabled="activeDesk !== 'faculty' && activeDesk !== 'hod'" class="inline-field" style="width: 95px;" />
      </div>

      <div class="certified-statement">
        ‘Certified that the above mentioned work  is satisfactorily completed.’
      </div>

      <div style="margin-top: 14px;">
        <div class="doc-row">
          <span><strong>Signature of representative of BRACT :</strong> </span>
          <input type="text" v-model="content.signature_bract" :disabled="activeDesk !== 'director'" class="inline-field" style="flex: 1;" />
        </div>
        <div class="doc-row" style="margin-top: 6px;">
          <span><strong>Name of representative of BRACT :</strong> </span>
          <input type="text" v-model="content.name_bract" :disabled="activeDesk !== 'director'" class="inline-field" style="flex: 1;" />
        </div>

        <div class="doc-row" style="margin-top: 12px;">
          <span><strong>Signature of Work coordinator :</strong> </span>
          <input type="text" v-model="content.signature_coordinator" :disabled="activeDesk !== 'faculty'" class="inline-field" style="flex: 1;" />
        </div>
        <div class="doc-row" style="margin-top: 6px;">
          <span><strong>Name of Work coordinator :</strong> </span>
          <input type="text" v-model="content.name_coordinator" :disabled="activeDesk !== 'faculty'" class="inline-field" style="flex: 1;" />
        </div>

        <div class="doc-row" style="margin-top: 12px;">
          <span><strong>Signature of staff from concerned department:</strong> </span>
          <input type="text" v-model="content.signature_staff" :disabled="activeDesk !== 'hod'" class="inline-field" style="flex: 1;" />
        </div>
        <div class="doc-row" style="margin-top: 6px;">
          <span><strong>Name of staff from concerned department:</strong> </span>
          <input type="text" v-model="content.name_staff" :disabled="activeDesk !== 'hod'" class="inline-field" style="flex: 1;" />
        </div>
      </div>
    </div>
  </div>

  <!-- FF 403: Requisition for Housekeeping -->
  <div v-else-if="docId === 'ff-403'">
    <p class="doc-instructions-para">
      Instructions: (1)Kindly furnish brief description of the work. (2)Please fill separate  FF403 for each category of work: i)cleaning: Toilets, passages, roads ,lifts, stairs, windows(glass panel) ii)Water supply: cleaning  of coolers, filters, taps&amp; tanks (3)Please attach separate sheet for each work and give  enough description /details of the  requirements.
    </p>

    <div :class="['doc-outline-box', !isFacultyEditable ? 'section-locked' : '']">
      <div v-if="!isFacultyEditable" class="lock-indicator-pill no-print">
        🔒 Section Locked (Filled by Faculty: Prof. Vijay Marathe)
      </div>

      <div class="box-title-center">Summary  of Required Work</div>

      <div class="doc-row" style="margin-top: 8px;">
        <span>Proposing Department : </span>
        <input type="text" v-model="content.proposing_department" :disabled="!isFacultyEditable" class="inline-field" style="flex: 1;" />
        <span style="margin-left: 14px;">Contact Person : </span>
        <input type="text" v-model="content.contact_person" :disabled="!isFacultyEditable" class="inline-field" style="flex: 1;" />
      </div>

      <div class="doc-row" style="margin-top: 6px;">
        <span>Extension No. : </span>
        <input type="text" v-model="content.extension_no" :disabled="!isFacultyEditable" class="inline-field" style="width: 140px;" />
      </div>

      <div class="doc-row" style="margin-top: 6px; flex-wrap: wrap; gap: 4px;">
        <span>Place of  work :         <strong>Building</strong> - </span>
        <input type="text" v-model="content.building" :disabled="!isFacultyEditable" class="inline-field" style="width: 100px;" />
        <span><strong>; Floor</strong> - </span>
        <input type="text" v-model="content.floor" :disabled="!isFacultyEditable" class="inline-field" style="width: 80px;" />
        <span><strong>; Room Number</strong> - </span>
        <input type="text" v-model="content.room_number" :disabled="!isFacultyEditable" class="inline-field" style="width: 170px;" />
      </div>

      <div class="doc-row" style="margin-top: 10px;">
        <span><strong>Date :</strong> </span>
        <input type="text" v-model="content.date" :disabled="!isFacultyEditable" class="inline-field" style="width: 95px;" />
        <span style="margin-left: auto;"><strong>Signature of the contact person :</strong> </span>
        <input type="text" v-model="content.signature_contact" :disabled="!isFacultyEditable" class="inline-field" style="width: 190px;" />
      </div>

      <div class="box-inner-divider"></div>

      <div class="doc-row" style="margin-top: 4px;">
        <span><strong>Remarks by H.O.D.</strong> (if any) : </span>
      </div>
      <textarea v-model="content.remarks_hod" :disabled="!isHodEditable" rows="2" class="box-textarea-field"></textarea>

      <div class="doc-row" style="margin-top: 8px;">
        <span><strong>Date :</strong> </span>
        <input type="text" v-model="content.date_hod" :disabled="!isHodEditable" class="inline-field" style="width: 95px;" />
        <span style="margin-left: auto;"><strong>Signature of Head of Department :</strong> </span>
        <input type="text" v-model="content.signature_hod" :disabled="!isHodEditable" class="inline-field" style="width: 200px;" />
      </div>
    </div>

    <div :class="['doc-vertical-table-box', !isHodEditable ? 'section-locked' : '']" style="margin-top: 12px;">
      <div v-if="!isHodEditable" class="lock-indicator-pill no-print">
        🔒 Section Locked (Accessible at HOD Desk: Dr. V. S. Deshpande)
      </div>

      <div class="table-box-header">For  the  use  of  Department  of  Civil  Maintenance &amp; Housekeeping</div>

      <div class="doc-row" style="margin-top: 8px;">
        <span>Received on : </span>
        <input type="text" v-model="content.received_on" :disabled="!isHodEditable" class="inline-field" style="width: 95px;" />
        <span style="margin-left: auto;">Inward number : </span>
        <input type="text" v-model="content.inward_number" :disabled="!isHodEditable" class="inline-field" style="width: 150px;" />
      </div>

      <div style="margin-top: 8px; font-weight: 700; font-size: 11.5px;">Comments by HOD Civil Maintenance:</div>
      <textarea v-model="content.comments_hod_civil" :disabled="!isHodEditable" rows="2" class="box-textarea-field" style="margin-top: 4px;"></textarea>

      <div class="doc-row" style="margin-top: 10px; justify-content: flex-end;">
        <span><strong>Signature of HOD(Civil Maintenance) :</strong> </span>
        <input type="text" v-model="content.signature_hod_civil" :disabled="!isHodEditable" class="inline-field" style="width: 220px;" />
      </div>
    </div>

    <div :class="['doc-vertical-table-box', !isDirectorEditable ? 'section-locked' : '']" style="margin-top: 12px;">
      <div v-if="!isDirectorEditable" class="lock-indicator-pill no-print">
        🔒 Section Locked (Accessible at Director / Dean Desk: Dr. Rajesh Jalnekar)
      </div>

      <div class="table-box-header">Director’s Approval <span style="font-weight: 400;">(with comments, if any):</span></div>
      <textarea v-model="content.director_approval" :disabled="!isDirectorEditable" rows="3" class="box-textarea-field" style="margin-top: 6px;"></textarea>

      <div class="doc-row" style="margin-top: 10px;">
        <span><strong>Date:</strong> </span>
        <input type="text" v-model="content.date_director" :disabled="!isDirectorEditable" class="inline-field" style="width: 100px;" />
        <span style="margin-left: auto;"><strong>Director :</strong> </span>
        <input type="text" v-model="content.signature_director" :disabled="!isDirectorEditable" class="inline-field" style="width: 220px;" />
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  docId: { type: String, required: true },
  content: { type: Object, required: true },
  activeDesk: { type: String, default: 'faculty' },
  isFacultyEditable: { type: Boolean, default: true },
  isHodEditable: { type: Boolean, default: true },
  isDirectorEditable: { type: Boolean, default: true }
});
</script>
