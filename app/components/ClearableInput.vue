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
    class="w-full"
    :ui="{
        base: 'rounded-full px-4 focus-visible:outline-0 focus-visible:ring-accented'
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
