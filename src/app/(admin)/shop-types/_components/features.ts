/** The API sends the keys it knows (`SHOP_FEATURES`); one with no words here shows as its key. */
const FEATURES: Record<string, { label: string; hint: string }> = {
  all_options: {
    label: 'Full lists',
    hint: 'Offers every category, unit and pack. For a shop that fits no type.',
  },
  mrp: {
    label: 'MRP',
    hint: 'Item form asks the printed price, and nothing sells above it.',
  },
  batch_on_bill: {
    label: 'Batch on the bill',
    hint: 'Bill shows batch, expiry and MRP, the batch can be picked, and strips or bags sell whole.',
  },
  salt: { label: 'Salt', hint: 'Item form asks the salt of a medicine; search finds it.' },
  technical_name: {
    label: 'Technical name',
    hint: 'Item form asks the technical name of a pesticide or fertilizer; search finds it.',
  },
  bill_patient: { label: 'Patient and doctor', hint: 'Bill asks the patient and the doctor.' },
  bill_farmer: { label: 'Village and crop', hint: 'Bill asks the village and the crop.' },
  licences: {
    label: 'Licence numbers',
    hint: 'Settings asks the shop licences, printed at the top of every bill.',
  },
  variants: {
    label: 'Sizes and colours',
    hint: 'One form makes every size and colour of a thing, each with its own stock; the bill picks one.',
  },
  serial: {
    label: 'IMEI / serial number',
    hint: 'Purchase and bill ask each piece’s number. Reminds when empty, never blocks.',
  },
  warranty: {
    label: 'Warranty',
    hint: 'Item form asks the months; the bill prints the date it runs to.',
  },
};

export const featureLabel = (key: string) => FEATURES[key]?.label ?? key;
export const featureHint = (key: string) => FEATURES[key]?.hint;
