/** The API sends the keys it knows (`SHOP_FEATURES`); one with no words here shows as its key. */
const FEATURES: Record<string, { label: string; hint: string }> = {
  all_options: {
    label: 'Full lists',
    hint: 'Offers every category, unit and pack. For a shop that fits no type.',
  },
};

export const featureLabel = (key: string) => FEATURES[key]?.label ?? key;
export const featureHint = (key: string) => FEATURES[key]?.hint;
