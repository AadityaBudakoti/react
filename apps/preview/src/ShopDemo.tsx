/** Demo only: batch 5 (commerce). Currency switch drives every screen below. */
import { useState } from "react";
import { SegmentedControl } from "@aadi-ui/react";
import { ShopProvider, type Currency } from "@aadi-ui/commerce";
import { Shop5a } from "./ShopDemo5a";
import { Shop5b } from "./ShopDemo5b";
import { Shop5c } from "./ShopDemo5c";
import "./social-demo.css";
import "./calls-demo.css";
import "./shop-demo.css";

export function ShopDemo() {
  const [currency, setCurrency] = useState<Currency>("INR");
  return (
    <ShopProvider currency={currency}>
      <div className="shp-currency">
        <span id="shp-cur-label">Currency</span>
        <SegmentedControl
          aria-label="Currency"
          value={currency}
          onValueChange={(v) => setCurrency(v as Currency)}
          options={[
            { value: "INR", label: "₹ INR" },
            { value: "EUR", label: "€ EUR" },
            { value: "USD", label: "$ USD" },
          ]}
        />
      </div>
      <Shop5a currency={currency} />
      <Shop5b currency={currency} />
      <Shop5c currency={currency} />
    </ShopProvider>
  );
}
