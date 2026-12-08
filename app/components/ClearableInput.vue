<script setup lang="ts">
const model = defineModel<string>({required: true});
const emit = defineEmits(["update"]);

function clear(){
    model.value = "";
    emit('update');
}

</script>

<template>
  <UInput
    v-model="model"
    class="tw:w-full"
    :ui="{
        base: 'tw:rounded-full tw:px-4 tw:focus-visible:outline-0 tw:focus-visible:ring-accented'
    }"
    @update:model-value="emit('update')"
  >
    <template v-if="model?.length" #trailing>
      <UButton
        color="neutral"
        variant="link"
        size="sm"
        icon="i-lucide-circle-x"
        aria-label="Clear input"
        @click="clear"
      />
    </template>
  </UInput>
</template>
