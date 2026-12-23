import { linkClass, type GuideSection } from "../content/prose";

/** The links to the sections of a page, and to the questions within a section if it has any. */
export function SectionList({
  sections,
}: {
  sections: readonly (GuideSection & { items?: readonly GuideSection[] })[];
}) {
  return (
    <nav
      aria-labelledby="page-sections-title"
      className="mb-6 rounded-lg bg-muted/50 px-4 py-3 text-sm"
    >
      <p id="page-sections-title" className="mb-1.5 font-medium">
        On this page
      </p>
      <ul className="flex flex-col gap-1.5 sm:block sm:columns-2">
        {sections.map((section) => (
          <li key={section.id} className="break-inside-avoid sm:py-0.5">
            <a href={`#${section.id}`} className={linkClass}>
              {section.title}
            </a>
            {section.items && (
              <ul className="mt-1.5 mb-2 flex flex-col gap-1.5 pl-4">
                {section.items.map((item) => (
                  <li key={item.id}>
                    <a href={`#${item.id}`} className={linkClass}>
                      {item.title}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
