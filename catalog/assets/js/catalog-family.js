// Family role tabs use nanaOS's Tabs component while coordinating the
// independent role Playground and documentation panels on this page.
const mountedTabs = new WeakSet();

export function initCatalogFamilies(root = document) {
  root.querySelectorAll("n-tabs[data-catalog-family]").forEach((tabs) => {
    if (mountedTabs.has(tabs)) return;
    mountedTabs.add(tabs);

    const page = tabs.closest(".catalog-page");
    if (!page) return;

    const panels = [...page.querySelectorAll("[data-catalog-family-member]")];
    const playgroundPanels = [...page.querySelectorAll("[data-catalog-family-playground-member]")];
    const fallback = panels[0]?.dataset.catalogFamilyMember;
    if (!fallback) return;

    const valueFor = (member) => `catalog-family-${member}`;
    const panelFor = (member) => panels.find((panel) => panel.dataset.catalogFamilyMember === member);
    const playgroundPanelFor = (member) => playgroundPanels.find((panel) => panel.dataset.catalogFamilyPlaygroundMember === member);
    const tabFor = (member) => tabs.querySelector(`[role="tab"][id$="${valueFor(member)}-tab"]`);
    let activeMember = fallback;

    const connectTabs = () => {
      playgroundPanels.forEach((playgroundPanel) => {
        const member = playgroundPanel.dataset.catalogFamilyPlaygroundMember;
        const docMember = playgroundPanel.dataset.catalogFamilyDocMember || member;
        const tab = tabFor(member);
        const docPanel = panelFor(docMember);
        const controlledPanels = [docPanel?.id, playgroundPanel.id].filter(Boolean);
        tab?.setAttribute("aria-controls", controlledPanels.join(" "));
        // The page is generated with the tab's value as its id; the element adds an
        // instance prefix. Every panel, hidden or not, is named by a tab that exists.
        if (tab && docPanel) docPanel.setAttribute("aria-labelledby", tab.id);
      });
      const selectedPlayground = playgroundPanelFor(activeMember);
      const selectedDocPanel = panelFor(
        selectedPlayground?.dataset.catalogFamilyDocMember || activeMember,
      );
      const selectedTab = tabFor(activeMember);
      if (selectedDocPanel && selectedTab) selectedDocPanel.setAttribute("aria-labelledby", selectedTab.id);
    };

    const select = (member, { updateUrl = false } = {}) => {
      const selectedPlayground = playgroundPanelFor(member) ?? playgroundPanelFor(fallback);
      if (!selectedPlayground) return;
      const slug = selectedPlayground.dataset.catalogFamilyPlaygroundMember;
      const docMember = selectedPlayground.dataset.catalogFamilyDocMember || slug;
      const selected = panelFor(docMember) ?? panelFor(fallback);
      if (!selected) return;
      activeMember = slug;
      const restoreTabFocus = tabs.contains(document.activeElement);

      panels.forEach((panel) => { panel.hidden = panel !== selected; });
      playgroundPanels.forEach((panel) => {
        panel.hidden = panel !== selectedPlayground;
      });

      // Keep navigation inside the active viewport, before the rendered subject.
      const stage = selectedPlayground.querySelector(".playground__stage");
      const tabRow = tabs.closest(".catalog-family__playground-tabs");
      if (stage && tabRow && tabRow.parentElement !== stage) {
        stage.prepend(tabRow);
      }

      tabs.setAttribute("active", valueFor(slug));
      connectTabs();
      if (restoreTabFocus) requestAnimationFrame(() => tabFor(slug)?.focus({ preventScroll: true }));

      document.querySelectorAll('n-table-of-contents a[href^="#"]').forEach((link) => {
        const target = document.getElementById(link.getAttribute("href").slice(1));
        const panel = target?.closest("[data-catalog-family-member]");
        if (!panel) return;
        link.classList.add("catalog-family__toc-link");
        link.hidden = panel !== selected;
      });

      if (updateUrl) {
        const url = new URL(window.location.href);
        url.searchParams.set("mode", slug);
        const target = url.hash ? document.getElementById(url.hash.slice(1)) : null;
        if (
          target?.closest("[data-catalog-family-member]")?.hidden ||
          target?.closest("[data-catalog-family-playground-member]")?.hidden
        ) url.hash = "";
        history.replaceState(history.state, "", url);
      }
    };

    tabs.addEventListener("tabs-change", (event) => {
      if (event.target !== tabs) return;
      const member = String(event.detail?.active ?? "").replace(/^catalog-family-/, "");
      select(member, { updateUrl: true });
    });

    page.addEventListener("click", (event) => {
      const anchor = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
      if (!anchor) return;
      const target = document.getElementById(anchor.getAttribute("href").slice(1));
      const panel = target?.closest("[data-catalog-family-member]");
      if (panel && panels.includes(panel)) select(panel.dataset.catalogFamilyMember, { updateUrl: true });
    }, true);

    page.querySelectorAll("[data-catalog-configuration-form]").forEach((form) => {
      form.addEventListener("submit", (event) => event.preventDefault());
    });

    const hashTarget = window.location.hash ? document.getElementById(window.location.hash.slice(1)) : null;
    const hashPlaygroundMode = hashTarget?.closest("[data-catalog-family-playground-member]")?.dataset.catalogFamilyPlaygroundMember;
    const hashMember = hashTarget?.closest("[data-catalog-family-member]")?.dataset.catalogFamilyMember;
    const requested = hashPlaygroundMode ?? hashMember ?? new URLSearchParams(window.location.search).get("mode");
    select(requested ?? fallback);
    void customElements.whenDefined("n-tabs").then(async () => {
      await (tabs.updateComplete);
      requestAnimationFrame(connectTabs);
    });
  });
}
