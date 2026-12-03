import { loadTypographyModel } from '../lib/typography-values.mjs';

const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const displaySize = value => value.endsWith('rem') ? `${Number.parseFloat(value) * 16}px` : value;
const metric = value => `<span class="semantic-reference-table__metric">${escape(value)}</span>`;

export function renderTypographyRows(model) {
  const fluidScale = model.scales['fluid-28-64'];
  const displayBase = model.rows.find((row) => row.className === 'typography-display-64');
  const rows = model.rows.flatMap((row) => row.className === 'typography-display-48'
    ? [row, { kind: 'scale', role: 'display', variant: 'fluid-28-64', className: 'typography-display-64', base: displayBase, scale: fluidScale }]
    : [row]);
  return rows.map((row, index) => {
    const start = index === 0 || rows[index - 1].role !== row.role;
    const label = row.role[0].toUpperCase() + row.role.slice(1);
    if (row.kind === 'scale') {
      const base = row.base;
      const { light, dark } = base.resolved;
      return `<tr${start && index ? ' class="semantic-reference-table__group-start"' : ''} data-typography-scale="${escape(row.variant)}">
${start ? `  <th class="semantic-reference-table__role" scope="rowgroup" rowspan="${rows.filter(other => other.role === row.role).length}">${label}</th>\n` : ''}  <td class="data-table__token">.typography-display-64[data-type-scale="${escape(row.variant)}"]</td>
  <td><div data-type-container="display" class="semantic-reference-table__fluid-container"><p class="sample typography-display-64" data-type-scale="${escape(row.variant)}">The quick brown fox</p></div></td>
  <td>${escape(light['font-family'].split(',')[0].replaceAll('"', ''))}</td>
  <td>${metric(`${displaySize(row.scale.resolved.min)}–${displaySize(row.scale.resolved.max)}`)}</td>
  <td data-typography-weight>${escape(light['font-weight'])} / ${escape(dark['font-weight'])}</td>
  <td>${metric(light['line-height'])}</td>
  <td>${escape(light['letter-spacing'])} / ${escape(dark['letter-spacing'])}</td>
</tr>`;
    }
    const { light, dark } = row.resolved;
    const sample = row.role === 'mono' ? 'console.log(42)' : ['body', 'title'].includes(row.role) ? 'The quick brown fox jumps over the lazy dog' : 'The quick brown fox';
    return `<tr${start && index ? ' class="semantic-reference-table__group-start"' : ''} data-typography-class="${row.className}">
${start ? `  <th class="semantic-reference-table__role" scope="rowgroup" rowspan="${rows.filter(other => other.role === row.role).length}">${label}</th>\n` : ''}  <td class="data-table__token">.${row.className}</td>
  <td><p class="sample ${row.className}" lang="en">${sample}</p></td>
  <td>${escape(light['font-family'].split(',')[0].replaceAll('"', ''))}</td>
  <td>${metric(displaySize(light['font-size']))}</td>
  <td data-typography-weight>${escape(light['font-weight'])} / ${escape(dark['font-weight'])}</td>
  <td>${metric(light['line-height'])}</td>
  <td>${escape(light['letter-spacing'])} / ${escape(dark['letter-spacing'])}</td>
</tr>`;
  }).join('\n');
}

export function renderSemanticTypographyCatalog(sectionsHtml, { repoRoot }) {
  const model = loadTypographyModel(repoRoot);
  sectionsHtml = sectionsHtml.replace(/<!-- primitive-typography:([\w-]+) -->/g, (_, group) => {
    const values = Object.entries(model.primitives).filter(([name]) => name.startsWith(`--${group}-`));
    if (!values.length) throw new Error(`Unknown typography primitive group: ${group}`);
    return values.map(([name, value]) => `<li><code>${escape(group === 'font-family' ? name : group === 'font-size' ? displaySize(value).replace(/px$/, '') : value)}</code></li>`).join('\n');
  });
  const marker = '<!-- semantic-typography-catalog:rows -->';
  if (sectionsHtml.split(marker).length !== 2) throw new Error('Typography reference must use exactly one source-generated row marker');
  return sectionsHtml.replace(marker, () => renderTypographyRows(model));
}
