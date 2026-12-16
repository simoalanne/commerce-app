import * as z from "zod";

import { isValidPhoneNumber, isValidPostalCode } from "../address-validation.ts";

const required = (message: string) => z.string().trim().min(1, message).max(255);

export const CheckoutFormSchema = z.object({
  email: z.email("Enter your email address"),
  phone: z.string().trim().refine(isValidPhoneNumber, "Enter a valid phone number"),
  firstName: required("Enter your first name"),
  lastName: required("Enter your last name"),
  line1: required("Enter your address"),
  line2: z.string().trim().max(255),
  postalCode: z.string().trim().refine(isValidPostalCode, "Enter a valid postal code"),
  city: required("Enter your city"),
  country: z.string().length(2, "Choose a country"),
  provider: z.enum(["PAYTRAIL", "TEST", "STRIPE"], "Choose a payment method"),
});

export type CheckoutFormValues = z.output<typeof CheckoutFormSchema>;

export const emptyCheckoutForm = {
  email: "",
  phone: "",
  firstName: "",
  lastName: "",
  line1: "",
  line2: "",
  postalCode: "",
  city: "",
  country: "FI",
};

/** A fictional person, so that visitors of the demo need not enter their own details. */
export const demoCheckoutForm: typeof emptyCheckoutForm = {
  email: "ada.example@example.com",
  phone: "+358 40 123 4567",
  firstName: "Ada",
  lastName: "Example",
  line1: "1 Example Street",
  line2: "",
  postalCode: "00100",
  city: "Helsinki",
  country: "FI",
};

export const countries = ["FI", "SE", "NO", "DK", "EE", "DE", "FR", "NL", "GB", "US"];
