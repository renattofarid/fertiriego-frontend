import { onlyLettersSchema, requiredStringId } from "@/lib/core.schema";
import { z } from "zod";

const typeDocumentSchema = z.enum(["DNI", "RUC", "CE", "PASAPORTE"], {
  error: "Debe seleccionar un tipo de documento",
});

const typePersonSchema = z.enum(["NATURAL", "JURIDICA", "EXTRANJERO"], {
  error: "Debe seleccionar un tipo de persona",
});

const genderSchema = z.enum(["M", "F", "O"], {
  error: "Debe seleccionar un género",
});

export type TypeDocument = z.infer<typeof typeDocumentSchema>;
export type TypePerson = z.infer<typeof typePersonSchema>;
export type Gender = z.infer<typeof genderSchema>;

const personBaseSchema = z
  .object({
    type_document: typeDocumentSchema,

    type_person: typePersonSchema,

    // La validación de formato/longitud es condicional al tipo de documento
    // y se resuelve en el superRefine: para proveedores/personas EXTRANJERO
    // el número de documento es libre (no es RUC ni DNI).
    number_document: z
      .string()
      .min(1, "El número de documento es obligatorio"),

    names: onlyLettersSchema("nombre"),
    gender: genderSchema.optional(),
    birth_date: z
      .string()
      .optional()
      .refine(
        (val) => !val || !isNaN(Date.parse(val)),
        "Ingrese una fecha válida"
      ),
    father_surname: onlyLettersSchema("apellido paterno"),
    mother_surname: onlyLettersSchema("apellido materno"),

    business_name: z
      .string()
      .max(255, "La razón social no puede exceder 255 caracteres")
      .optional()
      .or(z.literal("")),

    commercial_name: z
      .string()
      .max(255, "El nombre comercial no puede exceder 255 caracteres")
      .optional()
      .or(z.literal("")),

    address: z
      .string()
      .min(5, "La dirección debe tener al menos 5 caracteres")
      .max(200, "La dirección no puede exceder 200 caracteres")
      .optional()
      .or(z.literal("")),

    phone: z
      .string()
      .regex(/^[0-9]{9}$/, "El teléfono debe tener exactamente 9 dígitos")
      .optional()
      .or(z.literal("")),

    email: z
      .string()
      .email("Ingrese un correo electrónico válido")
      .max(255, "El correo no puede exceder 255 caracteres")
      .optional()
      .or(z.literal("")),

    // ocupation: z
    //   .string()
    //   .max(100, "La ocupación no puede exceder 100 caracteres")
    //   .optional()
    //   .or(z.literal("")),

    driver_license: z
      .string()
      .max(20, "La licencia no puede exceder 20 caracteres")
      .optional()
      .or(z.literal("")),

    hire_date: z
      .string()
      .optional()
      .refine(
        (val) => !val || !isNaN(Date.parse(val)),
        "Ingrese una fecha válida"
      ),

    vacation_days_per_year: z
      .string()
      .optional()
      .refine(
        (val) => !val || /^[0-9]+$/.test(val),
        "Ingrese solo números"
      )
      .refine(
        (val) => !val || (Number(val) >= 0 && Number(val) <= 365),
        "Debe estar entre 0 y 365 días"
      ),

    role_id: requiredStringId("Debe seleccionar un rol válido"),
  });

// Zod no permite `.partial()` sobre un esquema con refinamientos: las reglas
// condicionales se aplican por separado a crear y actualizar.
const validatePerson = (
  data: Partial<z.infer<typeof personBaseSchema>>,
  ctx: z.RefinementCtx,
) => {
  const numberDocument = data.number_document ?? "";

  // Validación condicional para business_name (solo personas jurídicas)
  if (data.type_person === "JURIDICA") {
    if (!data.business_name || data.business_name.trim() === "") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "La razón social es obligatoria para personas jurídicas",
        path: ["business_name"],
      });
    }
  }
  if (data.type_person === "NATURAL") {
    if (!data.names || data.names.trim() === "") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "El nombre es obligatorio para personas naturales",
        path: ["names"],
      });
    }

    if (!data.father_surname || data.father_surname.trim() === "") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "El apellido paterno es obligatorio para personas naturales",
        path: ["father_surname"],
      });
    }
    if (!data.mother_surname || data.mother_surname.trim() === "") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "El apellido materno es obligatorio para personas naturales",
        path: ["mother_surname"],
      });
    }

    // if (!data.ocupation || data.ocupation.trim() === "") {
    //   ctx.addIssue({
    //     code: z.ZodIssueCode.custom,
    //     message: "La ocupación es obligatoria para personas naturales",
    //     path: ["ocupation"],
    //   });
    // }
  }

  // Proveedores/personas EXTRANJERO: es una persona (no una empresa), así
  // que se completan nombres y apellidos igual que NATURAL, pero el
  // apellido materno queda opcional (no todos los países usan ese formato).
  if (data.type_person === "EXTRANJERO") {
    if (!data.names || data.names.trim() === "") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "El nombre es obligatorio",
        path: ["names"],
      });
    }
    if (!data.father_surname || data.father_surname.trim() === "") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "El apellido es obligatorio",
        path: ["father_surname"],
      });
    }
  }

  // Para proveedores/personas EXTRANJERO el número de documento es libre:
  // no es RUC ni DNI, así que no se le exige formato ni longitud fija.
  if (data.type_person === "EXTRANJERO") {
    return;
  }

  // Validaciones específicas por tipo de documento
  if (data.type_document === "DNI") {
    if (!/^[0-9]+$/.test(numberDocument)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "El DNI solo puede contener números",
        path: ["number_document"],
      });
    } else if (numberDocument.length !== 8) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "El DNI debe tener exactamente 8 dígitos",
        path: ["number_document"],
      });
    }
  }

  if (data.type_document === "RUC") {
    if (!/^[0-9]+$/.test(numberDocument)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "El RUC solo puede contener números",
        path: ["number_document"],
      });
    } else if (numberDocument.length !== 11) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "El RUC debe tener exactamente 11 dígitos",
        path: ["number_document"],
      });
    }
  }

  if (data.type_document === "CE") {
    if (!/^[0-9]+$/.test(numberDocument)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "El Carnet de Extranjería solo puede contener números",
        path: ["number_document"],
      });
    } else if (
      numberDocument.length < 8 ||
      numberDocument.length > 9
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "El Carnet de Extranjería debe tener entre 8 y 9 dígitos",
        path: ["number_document"],
      });
    }
  }

  if (
    data.type_document === "PASAPORTE" &&
    (numberDocument.length < 8 || numberDocument.length > 11)
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "El Pasaporte debe tener entre 8 y 11 caracteres",
      path: ["number_document"],
    });
  }
};

export const personCreateSchema = personBaseSchema.superRefine(validatePerson);

export const personUpdateSchema = personBaseSchema
  .partial()
  .extend({
    business_name: personBaseSchema.shape.business_name
      .optional()
      .or(z.literal("")),
  })
  .superRefine(validatePerson);

export type PersonSchema = z.infer<typeof personCreateSchema>;
