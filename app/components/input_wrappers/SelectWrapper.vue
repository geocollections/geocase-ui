<template>
  <v-select
    class="[&.chips-select_.v-select\_\_selections]:py-2 [&.chips-select_.v-chip]:m-[3px]! [&.chips-select_.v-label]:font-bold"
    v-bind="$attrs"
    hide-details
    density="compact"
    item-title="text"
    item-value="value"
    :class="isPagination ? 'z-2005' : 'z-2020'"
  >
    <template
      v-slot:prepend-inner
      v-if="useCustomPrependInner && useCustomPrependInner.length > 0"
    >
      <div class="mt-1.25 mr-1 mb-0.75 font-bold whitespace-nowrap text-black">{{ useCustomPrependInner }}</div>
    </template>
  </v-select>
</template>

<script>
export default {
  name: "SelectWrapper",
  props: {
    useCustomPrependInner: {
      type: String,
      default: "",
    },
    isPagination: Boolean,
  },
};
</script>
