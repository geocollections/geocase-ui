export default defineEventHandler((event) => {
  const { apiBase } = useRuntimeConfig(event);
  return proxyRequest(
    event,
    `${apiBase.replace(/\/$/, "")}/v1/opensearch/search${getRequestURL(event).search}`,
  );
});
