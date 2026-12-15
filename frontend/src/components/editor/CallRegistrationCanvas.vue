<template>
  <div>
    <p v-if="docId === 'ff-553'" class="doc-instructions-para" style="font-size: 11px;">
      (Note: This form automatically gets recorded on <span style="color:#1d4ed8; text-decoration:underline;">www.vit.net</span> when a complaint is booked)
    </p>

    <div style="text-align: center; font-weight: 700; font-size: 14px; color: #7f1d1d; margin: 18px 0 12px; letter-spacing: 0.4px;">
      {{ docId === 'ff-553' ? 'REGISTER A MECHANICAL MAINTENANCE CALL' : 'REGISTER AN ELECTRICAL MAINTENANCE CALL' }}
    </div>

    <div style="font-size: 11.5px; color: #000; margin-bottom: 6px;">Top of Form</div>

    <div class="doc-outline-box" style="padding: 18px 20px;">
      <div class="doc-row" style="margin-bottom: 14px;">
        <span style="min-width: 175px; font-weight: 700;">Department :</span>
        <input type="text" v-model="content.department" class="inline-field" style="flex: 1;" />
      </div>

      <div class="doc-row" style="margin-bottom: 14px;">
        <span style="min-width: 175px; font-weight: 700;">Name :</span>
        <input type="text" v-model="content.name" class="inline-field" style="flex: 1;" />
      </div>

      <div class="doc-row" style="margin-bottom: 14px;">
        <span style="min-width: 175px; font-weight: 700;">Room No. :</span>
        <input type="text" v-model="content.room_no" class="inline-field" style="flex: 1;" />
      </div>

      <div class="doc-row" style="margin-bottom: 14px;">
        <span style="min-width: 175px; font-weight: 700;">{{ docId === 'ff-553' ? 'Mobile/Extension No. :' : 'Mobile/ Extension No. :' }}</span>
        <input type="text" v-model="content.ext_mobile" class="inline-field" style="flex: 1;" />
      </div>

      <div class="doc-row" style="margin-bottom: 14px;">
        <span style="min-width: 175px; font-weight: 700;">Email Id :</span>
        <input type="text" v-model="content.email" class="inline-field" style="flex: 1;" />
      </div>

      <div style="font-weight: 700; font-size: 11.5px; margin-bottom: 4px;">Description :</div>
      <textarea
        v-model="content.problem_description"
        rows="4"
        class="box-textarea-field"
        placeholder="Describe maintenance issue, equipment ID, and observations..."
      ></textarea>
    </div>

    <div style="font-size: 11.5px; color: #000; margin-top: 8px;">Bottom of Form</div>
  </div>
</template>

<script setup>
defineProps({
  docId: { type: String, required: true },
  content: { type: Object, required: true }
});
</script>
