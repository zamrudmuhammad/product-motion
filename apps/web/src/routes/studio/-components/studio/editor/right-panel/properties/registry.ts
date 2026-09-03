import type { ComponentType } from "react";
import type { configKind } from "../../copy";
import { BadgeSettings } from "./badge/BadgeSettings";
import { CopyPropertiesSettings } from "./copy/CopyPropertiesSettings";
import { LogoSettings } from "./logo/LogoSettings";
import { ProductTypeSettings } from "./product-info/ProductTypeSettings";
import type { PropertiesPanelProps } from "./types";

export type ConfigKind = ReturnType<typeof configKind>;

export const PROPERTIES_REGISTRY: Partial<
	Record<ConfigKind, ComponentType<PropertiesPanelProps>>
> = {
	logo: LogoSettings,
	product_info: ProductTypeSettings,
	badge: BadgeSettings,
	copy: CopyPropertiesSettings,
};
