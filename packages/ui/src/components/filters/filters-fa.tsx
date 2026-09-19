import { toFaNumber } from "@workspace/ui/lib/format"
import type { FilterLabels } from "@workspace/ui/components/filters/filters-types"
import type { FilterOperatorLabels } from "@workspace/ui/components/filters/filters-operators"

/**
 * Complete Persian copy for the reui filter chrome. Passed as `labels` /
 * `operatorLabels` to `<Filters>` - the cascader bridges derive their own
 * strings from these, so option editors and the field picker ship no
 * English of their own either.
 */
export const FA_FILTER_LABELS: FilterLabels = {
  addFilter: "افزودن فیلتر",
  advancedFilter: "فیلتر پیشرفته",
  showRecords: "در این نما، رکوردهایی را نشان بده که",
  builderEmpty: "هنوز فیلتری نیست",
  builderEmptyHint: "یک فیلتر اضافه کنید تا نتایج محدود شود.",
  addCondition: "افزودن فیلتر",
  addConditionGroup: "افزودن گروه",
  addToGroup: "افزودن فیلتر به این گروه",
  removeGroup: "حذف گروه",
  wrapInGroup: "قرار دادن در گروه",
  ungroup: "خارج کردن از گروه",
  moveToTopLevel: "انتقال به سطح اصلی",
  moveToGroup: (position) => `انتقال به گروه ${toFaNumber(position)}`,
  reorder: "مرتب‌سازی",
  reorderHint: "با Alt و کلیدهای جهت‌دار بالا یا پایین جابه‌جا کنید",
  groupAll: "همه موارد زیر درست باشند…",
  groupAny: "یکی از موارد زیر درست باشد…",
  groupPlaceholder: "فیلترها را اینجا بکشید",
  rowLabel: (condition, depth) => `${condition}، سطح ${toFaNumber(depth)}`,
  groupLabel: (description, depth) => `${description} سطح ${toFaNumber(depth)}`,
  groupAnnouncement: (added) => (added ? "گروه اضافه شد" : "گروه حذف شد"),
  reorderAnnouncement: (label, position, total) =>
    `${label} به جایگاه ${toFaNumber(position)} از ${toFaNumber(total)} منتقل شد`,
  moveAnnouncement: (label, destination, position, total) =>
    `${label} به ${destination} منتقل شد، جایگاه ${toFaNumber(position)} از ${toFaNumber(total)}`,
  clearAll: "پاک کردن همه",
  groupMenu: "گزینه‌های گروه",
  searchFields: "جستجوی ویژگی‌ها…",
  searchOperators: "جستجوی عملگرها…",
  searchOptions: "جستجو…",
  back: "بازگشت",
  clear: "پاک کردن",
  apply: "اعمال",
  discard: "لغو تغییرات",
  empty: "نتیجه‌ای نیست",
  loading: "در حال بارگذاری…",
  loadingMore: "در حال بارگذاری موارد بیشتر…",
  loadMore: "بارگذاری بیشتر",
  error: "بارگذاری ناموفق بود",
  retry: "تلاش مجدد",
  where: "شرط",
  and: "و",
  or: "یا",
  combinator: "تغییر ترکیب‌کننده",
  combinatorLabel: (word) => `${word}، تغییر ترکیب‌کننده`,
  duplicate: "تکثیر",
  negate: "معکوس کردن",
  convertToAdvanced: "ویرایشگر پیشرفته",
  remove: "حذف",
  chipMenu: (fieldLabel) => `گزینه‌های فیلتر ${fieldLabel}`,
  filtersLabel: "فیلترها",
  filterLabel: (condition) => condition,
  readOnly: "فقط خواندنی. این فیلترها قابل تغییر نیستند.",
  pathSeparator: " > ",
  valuePlaceholder: "متن را وارد کنید…",
  selectPlaceholder: "انتخاب کنید…",
  noValue: "بدون مقدار",
  selectCondition: "انتخاب شرط",
  incomplete: "فیلتر ناقص",
  branchAffordance: "باز کردن فهرست",
  exclusiveHint: "با گزینه‌های دیگر قابل ترکیب نیست",
  exclusiveAnnouncement: (label, cleared) =>
    cleared === 1
      ? `${label} انتخاب شد. ۱ انتخاب دیگر پاک شد.`
      : `${label} انتخاب شد. ${toFaNumber(cleared)} انتخاب دیگر پاک شد.`,
  itemCount: (count) => `${toFaNumber(count)} مورد`,
  fieldsLabel: "ویژگی‌ها",
  resultsAnnouncement: (count) =>
    count === 1 ? "۱ نتیجه" : `${toFaNumber(count)} نتیجه`,
  actionsLabel: "اقدامات",
  stepAnnouncement: (step, label) => {
    if (step === "field") return `یک ویژگی انتخاب کنید. ${label}`
    if (step === "operator") return `یک شرط برای ${label} انتخاب کنید`
    return `مقداری برای ${label} وارد کنید`
  },
  countAnnouncement: (count) =>
    count === 1 ? "۱ فیلتر اعمال شد" : `${toFaNumber(count)} فیلتر اعمال شد`,
  valueCount: (count) => `${toFaNumber(count)} انتخاب‌شده`,
  valueDetail: (summary, values) => `${summary}: ${values.join("، ")}`,
  valueRange: (from, to) => `از ${from} تا ${to}`,
  rangeFrom: (fieldLabel) => `${fieldLabel} از`,
  rangeTo: (fieldLabel) => `${fieldLabel} تا`,
  rangeSeparator: "تا",
  negated: (operatorLabel) => `نه ${operatorLabel}`,
  issueOperator: "یک شرط انتخاب کنید",
  issueValue: "یک مقدار وارد کنید",
  issueRange: "هر دو سر بازه را وارد کنید",
  issueRangeOrder: "انتهای بازه قبل از ابتدای آن است",
  issueEmptyGroup: "این گروه هنوز شرطی ندارد",
  issueSummary: (count) =>
    count === 1
      ? "۱ ردیف نیازمند توجه است"
      : `${toFaNumber(count)} ردیف نیازمند توجه است`,
}

export const FA_FILTER_OPERATOR_LABELS: FilterOperatorLabels = {
  contains: "شامل",
  not_contains: "شامل نیست",
  starts_with: "شروع می‌شود با",
  ends_with: "پایان می‌یابد با",
  is: "برابر است",
  is_not: "برابر نیست",
  is_any_of: "یکی از",
  is_none_of: "هیچکدام از",
  has_any_of: "دارای یکی از",
  has_all_of: "دارای همه",
  has_none_of: "دارای هیچکدام",
  eq: "مساوی",
  neq: "نامساوی",
  gt: "بزرگ‌تر از",
  gte: "بزرگ‌تر یا مساوی",
  lt: "کوچک‌تر از",
  lte: "کوچک‌تر یا مساوی",
  between: "بین",
  not_between: "خارج از بازه",
  is_before: "قبل از",
  is_after: "بعد از",
  is_on_or_before: "در یا قبل از",
  is_on_or_after: "در یا بعد از",
  empty: "خالی است",
  not_empty: "خالی نیست",
}
