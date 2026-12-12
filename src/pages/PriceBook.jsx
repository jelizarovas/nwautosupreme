import { TabPanel, Tabs } from "@jel/ui";
import { catalogue } from "../lib/catalogue.js";
import { SectionHead } from "../components/ui.jsx";
import { CATEGORY_ICONS, ItemGrid } from "../components/Catalogue.jsx";
import { CallBand } from "../components/Blocks.jsx";
import { SlidersIcon } from "../icons/automotive-icons.jsx";

export function PriceBook() {
  const tabs = [
    { id: "all", label: "All", icon: SlidersIcon, count: catalogue.items.length, countNoun: "services" },
    ...catalogue.categories.map(category => ({ id: category.id, label: category.label, icon: CATEGORY_ICONS[category.id], count: category.count, countNoun: "services" })),
  ];
  return (
    <>
      <section aria-labelledby="pb-title" className="wrap pb-6 pt-10 lg:pt-16">
        <SectionHead as="h1" id="pb-title" title="Price book" lede="Prices marked ‘From’ vary by vehicle. Choose a service to see what’s included." />
      </section>
      <section aria-label="Services by category" className="wrap pb-20 lg:pb-28">
        <Tabs label="Price book categories" items={tabs} defaultValue="all" param="category" className="flex flex-col gap-8">
          <TabPanel id="all"><ItemGrid items={catalogue.items} /></TabPanel>
          {catalogue.categories.map(category => (
            <TabPanel key={category.id} id={category.id}>
              <p className="m-0 mb-6 text-lg text-muted-foreground">{category.blurb}</p>
              <ItemGrid items={category.items} showCategory={false} />
            </TabPanel>
          ))}
        </Tabs>
      </section>
      <CallBand />
    </>
  );
}
