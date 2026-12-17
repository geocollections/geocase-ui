<script setup lang="ts">
interface SpecimenHeader {
  text: string;
  value: string;
}

type SpecimenItem = Record<string, unknown>;

withDefaults(
  defineProps<{
    headers?: SpecimenHeader[];
    items?: SpecimenItem[];
    density?: string;
    mobileBreakpoint?: number | string;
    disableSort?: boolean;
    disableFiltering?: boolean;
    disablePagination?: boolean;
    hideDefaultFooter?: boolean;
  }>(),
  {
    headers: () => [],
    items: () => [],
    density: "compact",
    mobileBreakpoint: undefined,
    disableSort: false,
    disableFiltering: false,
    disablePagination: false,
    hideDefaultFooter: false,
  },
);
</script>

<template>
  <div class="min-w-0 w-full">
    <table
      class="block w-full table-fixed border-collapse text-left md:table"
    >
      <tbody class="block md:table-row-group">
        <tr
          v-for="header in headers"
          :key="header.value"
          class="block border-b border-default last:border-b-0 md:table-row"
        >
          <th
            scope="row"
            class="block w-full px-4 pt-3 font-bold text-highlighted wrap-anywhere md:table-cell md:w-[190px] md:py-3 md:align-top"
          >
            {{ header.text }}
          </th>
          <td
            class="block min-w-0 w-full px-4 pb-3 leading-relaxed wrap-anywhere md:table-cell md:w-auto md:py-3 md:align-top"
          >
            <slot
              :name="`item.${header.value}`"
              :item="items[0]"
              :value="items[0]?.[header.value]"
            >
              {{ items[0]?.[header.value] }}
            </slot>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
