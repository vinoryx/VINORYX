// Add the shared customer-menu term display after the protected template is
// decrypted. The program remains behind the same owner/member authorization.
export function enhanceMenuProgram(template, menuScript) {
  if (template.includes('id="vxMenuTermIntegration"')) return template;
  const close = template.toLowerCase().lastIndexOf("</body>");
  if (close < 0 || typeof menuScript !== "string" || /<\/script/i.test(menuScript)) {
    throw new Error("Invalid menu term integration template");
  }
  return (template.slice(0, close) + '\n<script id="vxMenuTermIntegration">\n' + menuScript + '\n</script>\n' + template.slice(close))
    .replaceAll("R5.10.1", "R5.10.3")
    .replaceAll("R5.10.2", "R5.10.3");
}
