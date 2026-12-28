import * as React from "react";
import { TabPanel, Tabs, TabsList, TabsTrigger } from "@jel/ui";
import { catalogue } from "../lib/catalogue.js";
import { Link, useRouter } from "../lib/router.jsx";
import { SectionHead } from "../components/ui.jsx";
import { CATEGORY_ICONS, ItemGrid } from "../components/Catalogue.jsx";
import { CallBand } from "../components/Blocks.jsx";
import { ChevronRightIcon, SlidersIcon } from "../icons/automotive-icons.jsx";

function serviceCountText(count) {
  return `${count} ${count === 1 ? "service" : "services"}`;
}

export function PriceBook({ category }) {
  const { search, setSearch } = useRouter();
  const params = new URLSearchParams(search);
  const activeCategory = category?.id ?? "all";
  const custom = catalogue.items.filter(item => item.price.amount == null).length;
  function selectCategory(id) {
    if (id === "all") params.delete("category");
    else params.set("category", id);
    setSearch(params);
  }

  const tabs = [
    { id: "all", label: "All", icon: SlidersIcon, count: catalogue.items.length },
    ...catalogue.categories.map(category => ({
      id: category.id,
      label: category.label,
      icon: CATEGORY_ICONS[category.id] || SlidersIcon,
      count: category.count,
    })),
  ];

  return (
    <>
      <section aria-labelledby="pb-title" className="wrap pb-5 pt-10 lg:pt-16">
        <SectionHead
          as="h1"
          id="pb-title"
          title="Price book"
          lede={`${catalogue.items.length - custom} services have published prices. ${custom} need a custom quote. Prices marked “From” vary by vehicle.`}
        />
      </section>
      <section aria-label="Services by category" className="wrap pb-20 lg:pb-28">
        <Tabs
          label="Price book categories"
          value={activeCategory}
          onValueChange={selectCategory}
          className="pb-tabs"
        >
          <div className="pb-selector-bar">
            <TabsList className="pb-category-list">
              {tabs.map(tab => {
                const Icon = tab.icon;
                return (
                  <TabsTrigger key={tab.id} value={tab.id} className="pb-category-tab">
                    <Icon size={16} aria-hidden="true" />
                    <span>{tab.label}</span>
                    <span className="pb-tab-count" aria-hidden="true">{tab.count}</span>
                    <span className="sr-only">, {serviceCountText(tab.count)}</span>
                  </TabsTrigger>
                );
              })}
            </TabsList>
          </div>

          <TabPanel id="all">
            <div className="pb-sections">
              {catalogue.categories.map(category => {
                const Icon = CATEGORY_ICONS[category.id] || SlidersIcon;
                const headingId = `pb-group-${category.id}`;
                return (
                  <section key={category.id} aria-labelledby={headingId} className="pb-group">
                    <div className="pb-group-head">
                      <div>
                        <div className="pb-group-title-row">
                          <Icon size={20} aria-hidden="true" />
                          <h2 id={headingId} className="pb-group-title">{category.label}</h2>
                          <span className="pb-group-count">{serviceCountText(category.count)}</span>
                        </div>
                        <p className="pb-group-blurb">{category.blurb}</p>
                      </div>
                      {category.route && category.route !== "/contact" && (
                        <Link to={category.route} className="pb-group-link">
                          Service details <ChevronRightIcon size={16} aria-hidden="true" />
                        </Link>
                      )}
                    </div>
                    <ItemGrid items={category.items} showCategory={false} />
                  </section>
                );
              })}
            </div>
          </TabPanel>

          {catalogue.categories.map(category => (
            <TabPanel key={category.id} id={category.id}>
              <div className="pb-category-banner">
                <p>{category.blurb}</p>
                {category.route && category.route !== "/contact" && (
                  <Link to={category.route} className="pb-group-link">
                    Service details <ChevronRightIcon size={16} aria-hidden="true" />
                  </Link>
                )}
              </div>
              <ItemGrid items={category.items} showCategory={false} />
            </TabPanel>
          ))}
        </Tabs>
      </section>
      <CallBand category={category} />
    </>
  );
}
