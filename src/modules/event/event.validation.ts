import type { ErrorDetail } from "../../utils/AppError";

const ISO_DATE_PATTERN =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

const UPDATABLE_FIELDS = [
  "title",
  "description",
  "category",
  "date",
  "location",
  "total_seats",
  "price",
];

// True when a number has at most 2 decimal places (1500.12 is fine, 1500.123 is not)
const hasTwoDecimalPlaces = (value: number): boolean => {
  const scaled = value * 100;
  return Math.abs(scaled - Math.round(scaled)) < 1e-6;
};

const isNonEmptyString = (value: unknown): boolean => {
  return typeof value === "string" && value.trim() !== "";
};

// Used by create (partial = false: every field required) and update (partial = true: only sent fields checked)
export const validateEventFields = (body: any, partial: boolean): ErrorDetail[] => {
  const errors: ErrorDetail[] = [];
  const shouldCheck = (field: string): boolean => !partial || body[field] !== undefined;

  if (partial && !UPDATABLE_FIELDS.some((field) => body[field] !== undefined)) {
    errors.push({ field: "body", message: "Provide at least one updatable field" });
    return errors;
  }

  if (shouldCheck("title") && !isNonEmptyString(body.title)) {
    errors.push({ field: "title", message: "Title is required" });
  }

  if (shouldCheck("description") && !isNonEmptyString(body.description)) {
    errors.push({ field: "description", message: "Description is required" });
  }

  if (shouldCheck("category") && !isNonEmptyString(body.category)) {
    errors.push({ field: "category", message: "Category is required" });
  }

  if (shouldCheck("date")) {
    const isValidDate =
      typeof body.date === "string" &&
      ISO_DATE_PATTERN.test(body.date) &&
      !Number.isNaN(Date.parse(body.date));

    if (!isValidDate) {
      errors.push({ field: "date", message: "Date must be a valid ISO date" });
    }
  }

  if (shouldCheck("location") && !isNonEmptyString(body.location)) {
    errors.push({ field: "location", message: "Location is required" });
  }

  if (shouldCheck("total_seats")) {
    if (typeof body.total_seats !== "number" || !Number.isInteger(body.total_seats)) {
      errors.push({ field: "total_seats", message: "Total seats must be a whole number" });
    } else if (body.total_seats <= 0) {
      errors.push({ field: "total_seats", message: "Total seats must be greater than 0" });
    }
  }

  if (shouldCheck("price")) {
    if (typeof body.price !== "number" || Number.isNaN(body.price)) {
      errors.push({ field: "price", message: "Price is required" });
    } else if (body.price < 0) {
      errors.push({ field: "price", message: "Price must be 0 or greater" });
    } else if (!hasTwoDecimalPlaces(body.price)) {
      errors.push({ field: "price", message: "Price can have at most 2 decimal places" });
    }
  }

  return errors;
};

export const validateCreateEvent = (body: any): ErrorDetail[] => {
  return validateEventFields(body, false);
};

export const validateUpdateEvent = (body: any): ErrorDetail[] => {
  return validateEventFields(body, true);
};

// True for whole positive numbers only, such as "1" or "25". Rejects "abc", "0", "1.5", "-3".
export const isValidId = (value: string): boolean => {
  return /^[1-9]\d*$/.test(value) && Number(value) <= 2147483647;
};
