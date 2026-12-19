"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/app/button";
import { Textarea } from "@/components/ui/textarea";
import {
  purchaseSchemaCreate,
  purchaseSchemaUpdate,
  type PurchaseSchema,
} from "../lib/purchase.schema";
import { Plus, Trash2, Pencil } from "lucide-react";
import { FormSelect } from "@/components/FormSelect";
import type { PurchaseResource } from "../lib/purchase.interface";
import type { WarehouseResource } from "@/pages/warehouse/lib/warehouse.interface";
import type { ProductResource } from "@/pages/product/lib/product.interface";
import type { PersonResource } from "@/pages/person/lib/person.interface";
import type { PurchaseOrderResource } from "@/pages/purchase-order/lib/purchase-order.interface";
import { useState, useEffect } from "react";
import { SupplierCreateModal } from "@/pages/supplier/components/SupplierCreateModal";
import { WarehouseCreateModal } from "@/pages/warehouse/components/WarehouseCreateModal";

// El backend valida la suma de cuotas contra el total EXACTO de la compra
// (p. ej. 3.186, aunque en pantalla se vea 3.19). Se redondea a 6 decimales
// solo para limpiar el ruido de punto flotante (3.1859999999999995 -> 3.186).
const round6 = (n: number) => Math.round(n * 1e6) / 1e6;

// Tolerancia de redondeo a 2 decimales (lo que el usuario ve en pantalla).
const CENT_TOLERANCE = 0.01;

// Si la suma de cuotas difiere del total solo por redondeo visual, ajusta la
// última cuota para que la suma coincida exactamente con el total.
const snapInstallments = <T extends { amount: string }>(
  list: T[],
  total: number,
): T[] => {
  if (list.length === 0) return list;
  const sum = list.reduce((acc, i) => acc + parseFloat(i.amount), 0);
  const diff = total - sum;
  if (Math.abs(diff) === 0 || Math.abs(diff) > CENT_TOLERANCE) return list;
  const last = list.length - 1;
  const adjusted = round6(parseFloat(list[last].amount) + diff);
  return list.map((i, idx) =>
    idx === last ? { ...i, amount: String(adjusted) } : i,
  );
};
const MAX_LETTERS = 60;

// Reparte `total` en `count` partes de 2 decimales; la última absorbe el resto
// para que la suma sea exactamente el total.
const LETTER_PREFIX = "LT-";

// "LT-0099" -> "LT-0100" (conserva el relleno de ceros)
const incrementLetterNumber = (value: string): string => {
  const m = value.match(/^(.*?)(\d+)$/);
  if (!m) return value;
  return m[1] + String(Number(m[2]) + 1).padStart(m[2].length, "0");
};

const distributeAmount =(total: number, count: number): number[] => {
  if (count <= 0) return [];
  const base = Math.floor((total / count) * 100) / 100;
  const amounts = Array<number>(count).fill(base);
  amounts[count - 1] = Math.round((total - base * (count - 1)) * 100) / 100;
  return amounts;
};
import { formatNumber } from "@/lib/formatCurrency";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DOCUMENT_TYPES,
  PAYMENT_TYPES,
  CURRENCIES,
} from "../lib/purchase.interface";
import { errorToast } from "@/lib/core.function";
import { format, addMonths, addDays } from "date-fns";
import { GroupFormSection } from "@/components/GroupFormSection";
import {
  FileText,
  Package,
  CalendarDays,
  ShoppingCart,
  Receipt,
} from "lucide-react";
import EmptyState from "@/components/EmptyState";
import { FormSwitch } from "@/components/FormSwitch";
import { FormInput } from "@/components/FormInput";
import { PurchaseSummary } from "./PurchaseSummary";
import { FormSelectAsync } from "@/components/FormSelectAsync";
import { useProduct } from "@/pages/product/lib/product.hook";
import { useSuppliers } from "@/pages/supplier/lib/supplier.hook";
import { PurchaseDetailModal } from "./PurchaseDetailModal";
import { PurchaseDetailTable } from "./PurchaseDetailTable";
import { PurchaseInstallmentModal } from "./PurchaseInstallmentModal";
import { PurchaseInstallmentTable } from "./PurchaseInstallmentTable";
import { usePurchaseOrder } from "@/pages/purchase-order/lib/purchase-order.hook";
import { DatePickerFormField } from "@/components/DatePickerFormField";
import DatePicker from "@/components/DatePicker";
import { parseLocalDate } from "@/lib/utils";

interface PurchaseFormProps {
  defaultValues: Partial<PurchaseSchema>;
  onSubmit: (data: any) => void;
  onCancel?: () => void;
  isSubmitting?: boolean;
  mode?: "create" | "edit";
  warehouses: WarehouseResource[];
  purchase?: PurchaseResource;
  currentUserId: number;
  // Props para modo edit
  purchaseId?: number;
  detailsFromStore?: any[];
  installmentsFromStore?: any[];
  onRefreshDetails?: () => void;
  onRefreshInstallments?: () => void;
}

interface DetailRow {
  product_id: string;
  product_name?: string;
  quantity: string;
  unit_price: string;
  tax: number;
  subtotal: number;
  total: number;
}

interface InstallmentRow {
  due_days: string;
  amount: string;
  // Solo para pagos con LETRA
  letter_number?: string;
  due_date?: string;
}

// Referencia estable: un `= []` en los props crea un array nuevo en cada render
// y, al estar en las dependencias de un efecto, provoca un bucle infinito.
const EMPTY_LIST: any[] = [];

const EMPTY_INSTALLMENT: InstallmentRow = {
  due_days: "",
  amount: "",
  letter_number: "",
  due_date: "",
};

interface CostRow {
  // Presente solo para costos ya guardados (modo edición); ausente para
  // los costos nuevos que aún no se han enviado al backend.
  id?: number;
  description: string;
  total: string;
}

export const PurchaseForm = ({
  onCancel,
  defaultValues,
  onSubmit,
  isSubmitting = false,
  mode = "create",
  warehouses,
  currentUserId,
  purchase,
  purchaseId,
  detailsFromStore = EMPTY_LIST,
  installmentsFromStore = EMPTY_LIST,
  onRefreshDetails,
  onRefreshInstallments,
}: PurchaseFormProps) => {
  // Estados para detalles
  const [details, setDetails] = useState<DetailRow[]>([]);
  const [includeIgv, setIncludeIgv] = useState<boolean>(false);

  const IGV_RATE = 0.18;

  // Estados para modales (modo edit)
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [editingDetailId, setEditingDetailId] = useState<number | null>(null);
  const [isInstallmentModalOpen, setIsInstallmentModalOpen] = useState(false);
  const [editingInstallmentId, setEditingInstallmentId] = useState<
    number | null
  >(null);

  // Estado para modales
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
  const [isWarehouseModalOpen, setIsWarehouseModalOpen] = useState(false);
  const [warehousesList, setWarehousesList] =
    useState<WarehouseResource[]>(warehouses);

  const [editingDetailIndex, setEditingDetailIndex] = useState<number | null>(
    null,
  );
  const [currentDetail, setCurrentDetail] = useState<DetailRow>({
    product_id: "",
    quantity: "",
    unit_price: "",
    tax: 0,
    subtotal: 0,
    total: 0,
  });

  // Estados para cuotas
  const [installments, setInstallments] = useState<InstallmentRow[]>([]);
  const [letterInterval, setLetterInterval] = useState("30");
  const [letterCountText, setLetterCountText] = useState("");
  const [letterStart, setLetterStart] = useState("001");
  const [editingLetterIndex, setEditingLetterIndex] = useState<number | null>(
    null,
  );
  const [editingInstallmentIndex, setEditingInstallmentIndex] = useState<
    number | null
  >(null);
  const [currentInstallment, setCurrentInstallment] =
    useState<InstallmentRow>(EMPTY_INSTALLMENT);

  // Estados para costos adicionales (flete, seguro, aduana, etc.) que el
  // backend prorratea entre los ítems del detalle. Funciona igual en modo
  // crear y editar, ya que viaja dentro del mismo payload de la compra.
  const [costs, setCosts] = useState<CostRow[]>([]);
  const [editingCostIndex, setEditingCostIndex] = useState<number | null>(
    null,
  );
  const [currentCost, setCurrentCost] = useState<CostRow>({
    description: "",
    total: "",
  });

  const form = useForm({
    resolver: zodResolver(
      mode === "create" ? purchaseSchemaCreate : purchaseSchemaUpdate,
    ),
    defaultValues: {
      ...defaultValues,
      user_id: currentUserId.toString(),
      details: details.length > 0 ? details : [],
      installments: installments.length > 0 ? installments : [],
      purchase_cost: costs.length > 0 ? costs : [],
    },
    mode: "onChange",
  });

  // En modo edición, precargar los costos adicionales ya guardados en la
  // compra (llegan con su `id` real del backend).
  useEffect(() => {
    if (mode === "edit" && purchase?.purchase_cost) {
      const seeded: CostRow[] = purchase.purchase_cost.map((cost) => ({
        id: cost.id,
        description: cost.description,
        total: cost.total,
      }));
      setCosts(seeded);
      form.setValue("purchase_cost", seeded);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, purchase?.purchase_cost]);

  // Formulario separado para el switch de IGV
  const igvForm = useForm({
    defaultValues: {
      include_igv: includeIgv,
    },
  });

  // Formulario separado para los campos temporales de detalle
  const detailTempForm = useForm({
    defaultValues: {
      temp_product_id: currentDetail.product_id,
      temp_quantity: currentDetail.quantity,
      temp_unit_price: currentDetail.unit_price,
    },
  });

  // Estado para la orden de compra seleccionada desde el FormSelectAsync
  const [selectedPurchaseOrder, setSelectedPurchaseOrder] =
    useState<PurchaseOrderResource | null>(null);

  // Watch para la orden de compra seleccionada
  const selectedPurchaseOrderId = form.watch("purchase_order_id");

  // Watch para el tipo de pago
  const selectedPaymentType = form.watch("payment_type");
  const isLetter = selectedPaymentType === "LETRA";
  // En edición se detecta por el tipo de pago (normalizado) o, si el API no lo
  // trae igual, porque alguna cuota ya tiene número de letra.
  const isLetterPurchase =
    isLetter ||
    purchase?.payment_type?.trim().toUpperCase().startsWith("LETRA") ||
    installmentsFromStore.some((i) => !!i.letter_number);
  const showInstallments =
    selectedPaymentType === "CREDITO" || selectedPaymentType === "LETRA";
  // En edición, si cambian el tipo de pago se vuelven a ingresar las cuotas o
  // letras con el mismo bloque del crear; el backend las regenera al guardar.
  const paymentTypeChanged =
    mode === "edit" &&
    !!purchase?.payment_type &&
    selectedPaymentType !== purchase.payment_type;
  const regenInstallments = paymentTypeChanged && showInstallments;

  // Watch para el switch de IGV
  const watchIncludeIgv = igvForm.watch("include_igv");

  // Obtener proveedor seleccionado
  const supplierWatch = form.watch("supplier_id");
  const { data: suppliersData } = useSuppliers();
  const selectedSupplier = supplierWatch
    ? suppliersData?.data?.find((s) => s.id.toString() === supplierWatch)
    : undefined;

  // Watch para los campos temporales de detalle
  const watchTempProductId = detailTempForm.watch("temp_product_id");
  const watchTempQuantity = detailTempForm.watch("temp_quantity");
  const watchTempUnitPrice = detailTempForm.watch("temp_unit_price");

  // Sincronizar el estado includeIgv con el campo del formulario
  useEffect(() => {
    if (watchIncludeIgv !== includeIgv) {
      setIncludeIgv(watchIncludeIgv);

      // Si hay detalles, recalcular todos los precios
      if (details.length > 0) {
        const updatedDetails = details.map((detail) => {
          const quantity = parseFloat(detail.quantity);
          const unitPrice = parseFloat(detail.unit_price);
          let subtotal = quantity * unitPrice;
          let tax = 0;
          let total = 0;

          if (watchIncludeIgv) {
            // unitPrice incluye IGV: descomponer
            const totalIncl = quantity * unitPrice;
            subtotal = totalIncl / (1 + IGV_RATE);
            tax = totalIncl - subtotal;
            total = totalIncl;
          } else {
            tax = subtotal * IGV_RATE;
            total = subtotal + tax;
          }

          return {
            ...detail,
            tax,
            subtotal,
            total,
          };
        });

        setDetails(updatedDetails);
        form.setValue("details", updatedDetails);
      }
    }
  }, [watchIncludeIgv, includeIgv]);

  // Sincronizar los campos temporales con currentDetail
  useEffect(() => {
    if (watchTempProductId !== currentDetail.product_id) {
      setCurrentDetail((prev) => ({
        ...prev,
        product_id: watchTempProductId || "",
      }));
    }
  }, [watchTempProductId, currentDetail.product_id]);

  useEffect(() => {
    if (watchTempQuantity !== currentDetail.quantity) {
      setCurrentDetail((prev) => ({
        ...prev,
        quantity: watchTempQuantity || "",
      }));
    }
  }, [watchTempQuantity, currentDetail.quantity]);

  useEffect(() => {
    if (watchTempUnitPrice !== currentDetail.unit_price) {
      setCurrentDetail((prev) => ({
        ...prev,
        unit_price: watchTempUnitPrice || "",
      }));
    }
  }, [watchTempUnitPrice, currentDetail.unit_price]);

  useEffect(() => {
    setWarehousesList(warehouses);
  }, [warehouses]);

  const handleWarehouseCreated = (newWarehouse: WarehouseResource) => {
    setWarehousesList((prev) => [...prev, newWarehouse]);
    form.setValue("warehouse_id", newWarehouse.id.toString(), {
      shouldValidate: true,
    });
  };

  const handleSupplierCreated = (newSupplier: PersonResource) => {
    form.setValue("supplier_id", newSupplier.id.toString(), {
      shouldValidate: true,
    });
  };

  // Establecer fechas por defecto: emisión = hoy, vencimiento = hoy + 1 mes
  useEffect(() => {
    const today = new Date();
    form.setValue("issue_date", format(today, "yyyy-MM-dd"));
    form.setValue("due_date", format(addMonths(today, 1), "yyyy-MM-dd"));
  }, [form]);

  // Auto-llenar datos cuando se selecciona una orden de compra
  useEffect(() => {
    // Limpiar detalles siempre que cambie la orden de compra seleccionada
    setDetails([]);
    form.setValue("details", []);

    if (!selectedPurchaseOrderId || selectedPurchaseOrderId === "") {
      return;
    }

    const selectedPO = selectedPurchaseOrder;

    if (!selectedPO) return;

    // Auto-llenar proveedor y almacén
    form.setValue("supplier_id", selectedPO.supplier_id.toString());
    form.setValue("warehouse_id", selectedPO.warehouse_id.toString());

    // apply_igv=false → precio ya incluye IGV → switch CHECKED (include_igv=true)
    // apply_igv=true  → precio neto, se calculará IGV encima → switch UNCHECKED (include_igv=false)
    const poApplyIgv = Boolean(selectedPO.apply_igv);
    const priceIncludesIgv = !poApplyIgv;

    igvForm.setValue("include_igv", priceIncludesIgv);
    setIncludeIgv(priceIncludesIgv);

    // Auto-llenar detalles de la orden de compra
    if (selectedPO.details && selectedPO.details.length > 0) {
      // Solo lo pendiente: si el backend informa pendiente, se usa ese valor
      // y se omiten los ítems ya comprados por completo.
      const pendingQty = (d: (typeof selectedPO.details)[number]) =>
        d.quantity_pending_total ?? Number(d.quantity_requested);

      const poDetails: DetailRow[] = selectedPO.details
        .filter((detail) => pendingQty(detail) > 0)
        .map((detail) => {
        const pending = pendingQty(detail);
        const quantity = pending;
        const rawUnitPrice = parseFloat(detail.unit_price_estimated);

        let subtotal, tax, total;

        if (priceIncludesIgv) {
          // apply_igv=false: el precio incluye IGV → descomponer
          const totalIncl = quantity * rawUnitPrice;
          subtotal = totalIncl / (1 + IGV_RATE);
          tax = totalIncl - subtotal;
          total = totalIncl;
        } else {
          // apply_igv=true: el precio es neto → agregar IGV
          subtotal = quantity * rawUnitPrice;
          tax = subtotal * IGV_RATE;
          total = subtotal + tax;
        }

        return {
          product_id: detail.product_id.toString(),
          product_name: detail.product_name,
          quantity: pending.toString(),
          unit_price: String(rawUnitPrice),
          tax,
          subtotal,
          total,
        };
      });

      setDetails(poDetails);
      form.setValue("details", poDetails);
    }
  }, [selectedPurchaseOrderId, selectedPurchaseOrder, form, igvForm]);

  const [selectedProduct, setSelectedProduct] = useState<
    ProductResource | undefined
  >(undefined);

  // Funciones para detalles
  const handleAddDetail = () => {
    if (
      !currentDetail.product_id ||
      !currentDetail.quantity ||
      !currentDetail.unit_price
    ) {
      return;
    }

    if (!(parseFloat(currentDetail.quantity) >= 1)) {
      errorToast("La cantidad debe ser como mínimo 1");
      return;
    }

    const quantity = parseFloat(currentDetail.quantity);
    const unitPrice = parseFloat(currentDetail.unit_price);
    let subtotal = quantity * unitPrice;
    let tax = 0;
    let total = 0;

    if (includeIgv) {
      // unitPrice incluye IGV: descomponer
      const totalIncl = quantity * unitPrice;
      subtotal = totalIncl / (1 + IGV_RATE);
      tax = totalIncl - subtotal;
      total = totalIncl;
    } else {
      tax = subtotal * IGV_RATE;
      total = subtotal + tax;
    }

    const newDetail: DetailRow = {
      ...currentDetail,
      // Si el producto seleccionado coincide, usar su nombre; si no (p.ej. al
      // editar sin cambiar el producto), conservar el nombre ya guardado.
      product_name:
        selectedProduct &&
        selectedProduct.id.toString() === currentDetail.product_id
          ? selectedProduct.name
          : currentDetail.product_name,
      tax,
      subtotal,
      total,
    };

    if (editingDetailIndex !== null) {
      const updatedDetails = [...details];
      updatedDetails[editingDetailIndex] = newDetail;
      setDetails(updatedDetails);
      form.setValue("details", updatedDetails);
      setEditingDetailIndex(null);
    } else {
      const updatedDetails = [...details, newDetail];
      setDetails(updatedDetails);
      form.setValue("details", updatedDetails);
    }

    // Limpiar formulario y estado
    setCurrentDetail({
      product_id: "",
      quantity: "",
      unit_price: "",
      tax: 0,
      subtotal: 0,
      total: 0,
    });
    detailTempForm.reset({
      temp_product_id: "",
      temp_quantity: "",
      temp_unit_price: "",
    });
  };

  const handleEditDetail = (index: number) => {
    const detail = details[index];
    setCurrentDetail(detail);
    setEditingDetailIndex(index);
    setSelectedProduct(undefined);
    detailTempForm.setValue("temp_product_id", detail.product_id);
    detailTempForm.setValue("temp_quantity", detail.quantity);
    detailTempForm.setValue("temp_unit_price", detail.unit_price);
  };

  const handleRemoveDetail = (index: number) => {
    const updatedDetails = details.filter((_, i) => i !== index);
    setDetails(updatedDetails);
    form.setValue("details", updatedDetails);
  };

  const calculateDetailsTotal = () => {
    if (mode === "edit") {
      return detailsFromStore.reduce(
        (sum: number, d: any) => sum + (parseFloat(d.total) || 0),
        0,
      );
    }
    const sum = details.reduce((sum, detail) => sum + (detail.total || 0), 0);
    return sum;
  };

  // Funciones para cuotas
  const isCurrentInstallmentComplete = isLetter
    ? !!(
        currentInstallment.letter_number?.trim() &&
        currentInstallment.due_date &&
        currentInstallment.amount
      )
    : !!(currentInstallment.due_days && currentInstallment.amount);

  const handleAddInstallment = () => {
    if (!isCurrentInstallmentComplete) {
      return;
    }

    const newAmount = parseFloat(currentInstallment.amount);
    const purchaseTotal = calculateDetailsTotal();

    // Calcular el total de cuotas (excluyendo la que se está editando si aplica)
    let currentInstallmentsTotal = installments.reduce((sum, inst, idx) => {
      if (editingInstallmentIndex !== null && idx === editingInstallmentIndex) {
        return sum; // Excluir la cuota que se está editando
      }
      return sum + parseFloat(inst.amount);
    }, 0);

    // Validar que no exceda el total exacto de la compra (el backend hace la
    // misma comprobación, así que aquí no se puede ser más permisivo).
    if (
      round6(currentInstallmentsTotal + newAmount) >
      round6(purchaseTotal) + CENT_TOLERANCE
    ) {
      errorToast(
        `El total de cuotas no puede exceder el total de la compra (${round6(
          purchaseTotal,
        )}). Monto restante permitido: ${round6(
          Math.max(0, purchaseTotal - currentInstallmentsTotal),
        )}`,
      );
      return;
    }

    const newInstallment: InstallmentRow = { ...currentInstallment };

    if (editingInstallmentIndex !== null) {
      const raw = [...installments];
      raw[editingInstallmentIndex] = newInstallment;
      const updatedInstallments = snapInstallments(raw, purchaseTotal);
      setInstallments(updatedInstallments);
      form.setValue("installments", updatedInstallments);
      setEditingInstallmentIndex(null);
    } else {
      const updatedInstallments = snapInstallments(
        [...installments, newInstallment],
        purchaseTotal,
      );
      setInstallments(updatedInstallments);
      form.setValue("installments", updatedInstallments);
    }

    setCurrentInstallment(EMPTY_INSTALLMENT);
  };

  const handleEditInstallment = (index: number) => {
    const inst = installments[index];
    setCurrentInstallment(inst);
    setEditingInstallmentIndex(index);
  };

  const handleRemoveInstallment = (index: number) => {
    const updatedInstallments = installments.filter((_, i) => i !== index);
    setInstallments(updatedInstallments);
    form.setValue("installments", updatedInstallments);
  };

  const calculateInstallmentsTotal = () => {
    const sum = installments.reduce(
      (sum, inst) => sum + parseFloat(inst.amount),
      0,
    );
    return sum;
  };

  // Funciones para costos adicionales
  const handleAddCost = () => {
    if (!currentCost.description || !currentCost.total) {
      return;
    }

    const newCost: CostRow = { ...currentCost };

    if (editingCostIndex !== null) {
      const updatedCosts = [...costs];
      updatedCosts[editingCostIndex] = newCost;
      setCosts(updatedCosts);
      form.setValue("purchase_cost", updatedCosts);
      setEditingCostIndex(null);
    } else {
      const updatedCosts = [...costs, newCost];
      setCosts(updatedCosts);
      form.setValue("purchase_cost", updatedCosts);
    }

    setCurrentCost({ description: "", total: "" });
  };

  const handleEditCost = (index: number) => {
    setCurrentCost(costs[index]);
    setEditingCostIndex(index);
  };

  const handleRemoveCost = (index: number) => {
    const updatedCosts = costs.filter((_, i) => i !== index);
    setCosts(updatedCosts);
    form.setValue("purchase_cost", updatedCosts);
    if (editingCostIndex === index) {
      setEditingCostIndex(null);
      setCurrentCost({ description: "", total: "" });
    }
  };

  const calculateCostsTotal = () => {
    return costs.reduce((sum, cost) => sum + (parseFloat(cost.total) || 0), 0);
  };

  // Validar si las cuotas coinciden con el total (si hay cuotas)
  const installmentsMatchTotal = () => {
    if (installments.length === 0) return true; // Si no hay cuotas, está ok
    const purchaseTotal = calculateDetailsTotal();
    const installmentsTotal = calculateInstallmentsTotal();
    return Math.abs(purchaseTotal - installmentsTotal) <= CENT_TOLERANCE; // se ajusta al total exacto al guardar
  };

  // ---- Letras: la cantidad manda y el sistema reparte el monto ----
  const applyLetters = (rows: InstallmentRow[]) => {
    setInstallments(rows);
    form.setValue("installments", rows);
  };

  const intervalDays = Math.max(1, parseInt(letterInterval, 10) || 30);

  const buildLetters = (
    total: number,
    count: number,
    prev: InstallmentRow[],
  ): InstallmentRow[] => {
    const amounts = distributeAmount(total, count);
    const dates: Date[] = [];
    const numbers: string[] = [];
    return amounts.map((amount, i) => {
      const old = prev[i];
      const date = old?.due_date
        ? parseLocalDate(old.due_date)
        : addDays(i > 0 ? dates[i - 1] : new Date(), intervalDays);
      dates.push(date);
      // Las letras existentes conservan su número; las nuevas continúan
      // el correlativo de la anterior (o arrancan en el número inicial).
      const number =
        old?.letter_number ||
        (i > 0
          ? incrementLetterNumber(numbers[i - 1])
          : LETTER_PREFIX + letterStart);
      numbers.push(number);
      return {
        due_days: "",
        letter_number: number,
        due_date: format(date, "yyyy-MM-dd"),
        amount: String(amount),
      };
    });
  };

  // Renumera correlativamente desde la letra `index` con el número base dado
  const renumberFrom = (
    rows: InstallmentRow[],
    index: number,
    base: string,
  ): InstallmentRow[] => {
    let current = base;
    return rows.map((inst, i) => {
      if (i < index) return inst;
      if (i > index) current = incrementLetterNumber(current);
      return { ...inst, letter_number: current };
    });
  };

  const handleLetterStart = (raw: string) => {
    const digits = raw.replace(/\D/g, "").slice(0, 10);
    setLetterStart(digits);
    if (digits && installments.length > 0) {
      applyLetters(renumberFrom(installments, 0, LETTER_PREFIX + digits));
    }
  };

  const handleLetterNumber = (index: number, raw: string) => {
    const digits = raw.replace(/\D/g, "").slice(0, 10);
    if (index === 0) setLetterStart(digits);
    if (!digits) {
      handleLetterField(index, { letter_number: "" });
      return;
    }
    applyLetters(renumberFrom(installments, index, LETTER_PREFIX + digits));
  };

  // Texto del campo: permite borrar el número para escribir otro sin que
  // el valor controlado lo restituya de inmediato.
  useEffect(() => {
    if (installments.length > 0 && parseInt(letterCountText, 10) !== installments.length) {
      setLetterCountText(String(installments.length));
    }
    if (installments.length === 0 && calculateDetailsTotal() <= 0) {
      setLetterCountText("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [installments.length]);

  const handleLetterCount = (value: string) => {
    setLetterCountText(value);
    const n = Math.min(MAX_LETTERS, parseInt(value, 10));
    const total = calculateDetailsTotal();
    if (!n || n < 1 || total <= 0) return;
    applyLetters(buildLetters(total, n, installments));
  };

  const handleLetterInterval = (value: string) => {
    setLetterInterval(value);
    const days = parseInt(value, 10);
    if (!days || days < 1 || installments.length === 0) return;
    applyLetters(redateFromFirst(installments, days));
  };

  // Las fechas corren a partir de la primera letra: fecha1 + intervalo * n
  const redateFromFirst = (rows: InstallmentRow[], days: number) => {
    const first = rows[0]?.due_date;
    if (!first) return rows;
    const start = parseLocalDate(first);
    return rows.map((inst, i) =>
      i === 0
        ? inst
        : { ...inst, due_date: format(addDays(start, days * i), "yyyy-MM-dd") },
    );
  };

  const handleRemoveLetter = (index: number) => {
    const rest = installments.filter((_, i) => i !== index);
    const total = calculateDetailsTotal();
    if (rest.length === 0 || total <= 0) {
      applyLetters([]);
      return;
    }
    const rebuilt = buildLetters(total, rest.length, rest);
    // Mantiene el correlativo sin huecos desde la primera letra
    applyLetters(
      rebuilt[0].letter_number
        ? renumberFrom(rebuilt, 0, rebuilt[0].letter_number)
        : rebuilt,
    );
  };

  const handleLetterField = (
    index: number,
    patch: Partial<InstallmentRow>,
  ) => {
    const rows = installments.map((inst, i) =>
      i === index ? { ...inst, ...patch } : inst,
    );
    // Cambiar la fecha de la primera letra mueve todas las siguientes
    applyLetters(
      index === 0 && patch.due_date ? redateFromFirst(rows, intervalDays) : rows,
    );
  };

  // Al cambiar el monto de una letra, solo se reparte el saldo entre las
  // letras siguientes: las anteriores conservan lo que el usuario ya fijó.
  const handleLetterAmount = (index: number, value: string) => {
    const total = calculateDetailsTotal();
    const parsed = parseFloat(value);
    const following = installments.length - index - 1;
    if (isNaN(parsed) || following === 0) {
      handleLetterField(index, { amount: value });
      return;
    }
    const before = installments
      .slice(0, index)
      .reduce((acc, inst) => acc + (parseFloat(inst.amount) || 0), 0);
    const amount = Math.min(Math.max(parsed, 0), Math.max(total - before, 0));
    const others = distributeAmount(
      round6(total - before - amount),
      following,
    );
    applyLetters(
      installments.map((inst, i) => {
        if (i < index) return inst;
        if (i === index)
          return { ...inst, amount: parsed === amount ? value : String(amount) };
        return { ...inst, amount: String(others[i - index - 1]) };
      }),
    );
  };

  // Auto-llenar cuota de 30 días cuando el pago es a crédito y cambian los detalles
  useEffect(() => {
    if (mode === "edit" && !regenInstallments) {
      if (installments.length > 0) {
        setInstallments([]);
        form.setValue("installments", []);
      }
      return;
    }

    if (selectedPaymentType === "LETRA") {
      // Las letras se recalculan según el total: se conserva la cantidad,
      // número y fecha de las existentes y el monto se reparte en partes iguales.
      const total = calculateDetailsTotal();
      if (total <= 0) {
        applyLetters([]);
        return;
      }
      const prev = installments.every((inst) => !!inst.due_date)
        ? installments
        : [];
      applyLetters(buildLetters(total, prev.length || 1, prev));
      return;
    }

    if (selectedPaymentType !== "CREDITO") {
      // Limpiar cuotas si se cambia a otro tipo de pago
      if (installments.length > 0) {
        setInstallments([]);
        form.setValue("installments", []);
      }
      return;
    }

    const total = calculateDetailsTotal();
    if (total <= 0) {
      setInstallments([]);
      form.setValue("installments", []);
      return;
    }

    const autoInstallment: InstallmentRow = {
      due_days: "30",
      amount: String(round6(total)),
    };
    setInstallments([autoInstallment]);
    form.setValue("installments", [autoInstallment]);
  }, [details, detailsFromStore, selectedPaymentType, mode, regenInstallments]);

  // Datos y funciones para el resumen (dependiendo del modo)
  const summaryDetails = mode === "edit" ? detailsFromStore : details;
  const summaryInstallments =
    mode === "edit" ? installmentsFromStore : installments;

  const calculateSummarySubtotalTotal = () => {
    const sum = summaryDetails.reduce(
      (sum, detail: any) => sum + (parseFloat(detail.subtotal) || 0),
      0,
    );
    return sum;
  };

  const calculateSummaryTaxTotal = () => {
    const sum = summaryDetails.reduce(
      (sum, detail: any) =>
        sum + (isNaN(parseFloat(detail.tax)) ? 0 : parseFloat(detail.tax)),
      0,
    );
    return sum;
  };

  const calculateSummaryDetailsTotal = () => {
    const sum = summaryDetails.reduce(
      (sum, detail: any) => sum + (parseFloat(detail.total) || 0),
      0,
    );
    return sum;
  };

  const handleFormSubmit = (data: any) => {
    // En modo edit, solo enviar datos del formulario principal, salvo que
    // hayan cambiado el tipo de pago: ahí se envían las nuevas cuotas/letras.
    if (mode === "edit" && !paymentTypeChanged) {
      onSubmit(data);
      return;
    }

    // Validaciones para modo create
    // Validar que si es a crédito, debe tener cuotas
    if (showInstallments && installments.length === 0) {
      errorToast(
        isLetter
          ? "Para pagos con letra, debe agregar al menos una letra"
          : "Para pagos a crédito, debe agregar al menos una cuota",
      );
      return;
    }

    if (isLetter && installments.some((i) => !i.letter_number?.trim())) {
      errorToast("Ingrese el número de cada letra");
      return;
    }

    // Validar que las cuotas coincidan con el total si hay cuotas
    if (installments.length > 0 && !installmentsMatchTotal()) {
      errorToast(
        `El total de cuotas (${formatNumber(
          calculateInstallmentsTotal(),
        )}) debe ser igual al total de la compra (${formatNumber(
          calculateDetailsTotal(),
        )})`,
      );
      return;
    }

    // Preparar cuotas según el tipo de pago
    let validInstallments;

    if (selectedPaymentType === "CONTADO") {
      // Para pagos al contado, crear automáticamente una cuota con el total
      const totalAmount = calculateDetailsTotal();
      validInstallments = [
        {
          due_days: "1",
          amount: String(round6(totalAmount)),
        },
      ];
    } else if (isLetter) {
      // Letras: { letter_number, due_date, amount }
      validInstallments = snapInstallments(
        installments.filter(
          (inst) => inst.letter_number && inst.due_date && inst.amount,
        ),
        calculateDetailsTotal(),
      ).map((inst) => ({
        letter_number: inst.letter_number,
        due_date: inst.due_date,
        amount: inst.amount,
      }));
    } else {
      // Para pagos a crédito, usar las cuotas ingresadas
      validInstallments = snapInstallments(
        installments.filter((inst) => inst.due_days && inst.amount),
        calculateDetailsTotal(),
      ).map((inst) => ({
        due_days: inst.due_days,
        amount: inst.amount,
      }));
    }

    if (mode === "edit") {
      onSubmit({ ...data, installments: validInstallments });
      return;
    }

    const apiDetails = details.map((detail) => ({
      ...detail,
      unit_price: String(detail.subtotal / parseFloat(detail.quantity)),
    }));

    const apiCosts = costs.map((cost) => ({
      description: cost.description,
      total: cost.total,
    }));

    onSubmit({
      ...data,
      details: apiDetails,
      installments: validInstallments,
      purchase_cost: apiCosts,
    });
  };

  // Handlers para modales (modo edit)
  const handleAddDetailEdit = () => {
    setEditingDetailId(null);
    setIsDetailModalOpen(true);
  };

  const handleEditDetailEdit = (detailId: number) => {
    setEditingDetailId(detailId);
    setIsDetailModalOpen(true);
  };

  const handleDetailModalClose = () => {
    setIsDetailModalOpen(false);
    setEditingDetailId(null);
    if (onRefreshDetails) {
      onRefreshDetails();
    }
  };

  const handleAddInstallmentEdit = () => {
    setEditingInstallmentId(null);
    setIsInstallmentModalOpen(true);
  };

  const handleEditInstallmentEdit = (installmentId: number) => {
    setEditingInstallmentId(installmentId);
    setIsInstallmentModalOpen(true);
  };

  const handleInstallmentModalClose = () => {
    setIsInstallmentModalOpen(false);
    setEditingInstallmentId(null);
    if (onRefreshInstallments) {
      onRefreshInstallments();
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleFormSubmit)} className="w-full">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {/* Columna izquierda: Formulario (2 cols) */}
          <div className="md:col-span-2 space-y-6">
            {/* Información General */}
            <GroupFormSection
              title="Información General"
              icon={FileText}
              cols={{ sm: 1, md: 2, lg: 3 }}
            >
              <div className="md:col-span-2 lg:col-span-3">
                <FormSelectAsync
                  control={form.control}
                  name="purchase_order_id"
                  label="Orden de Compra (Opcional - Auto-llena los datos)"
                  placeholder="Seleccione una orden de compra"
                  useQueryHook={usePurchaseOrder}
                  mapOptionFn={(purchaseOrder: PurchaseOrderResource) => ({
                    value: purchaseOrder.id.toString(),
                    label: `${purchaseOrder.correlativo} (${purchaseOrder.supplier_fullname})`,
                  })}
                  onValueChange={(_value, item) => {
                    setSelectedPurchaseOrder(item ?? null);
                  }}
                />
              </div>

              <div className="flex gap-2 items-end">
                <div className="flex-1 truncate">
                  <FormSelectAsync
                    control={form.control}
                    name="supplier_id"
                    label="Proveedor"
                    placeholder="Seleccione un proveedor"
                    useQueryHook={useSuppliers}
                    mapOptionFn={(p: PersonResource) => ({
                      value: p.id.toString(),
                      label:
                        p.business_name ?? `${p.names} ${p.father_surname}`,
                      description: p.number_document,
                    })}
                    preloadItemId={
                      mode === "edit"
                        ? defaultValues.supplier_id
                        : selectedPurchaseOrderId
                          ? supplierWatch
                          : undefined
                    }
                    disabled={mode === "edit"}
                  />
                </div>
                {mode === "create" && (
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    onClick={() => setIsSupplierModalOpen(true)}
                    className="flex-shrink-0"
                    title="Crear nuevo proveedor"
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                )}
              </div>

              <FormSelect
                control={form.control}
                name="document_type"
                label="Tipo de Documento"
                placeholder="Seleccione tipo"
                options={DOCUMENT_TYPES.map((dt) => ({
                  value: dt.value,
                  label: dt.label,
                }))}
              />

              <div className="flex gap-2 items-end">
                <div className="flex-1 truncate ">
                  <FormSelect
                    control={form.control}
                    name="warehouse_id"
                    label="Almacén"
                    placeholder="Seleccione un almacén"
                    options={warehousesList.map((warehouse) => ({
                      value: warehouse.id.toString(),
                      label: warehouse.name,
                    }))}
                    disabled={mode === "edit"}
                  />
                </div>
                {mode === "create" && (
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    onClick={() => setIsWarehouseModalOpen(true)}
                    className="flex-shrink-0"
                    title="Crear nuevo almacén"
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                )}
              </div>

              <FormInput
                control={form.control}
                name="document_number"
                label="Número de Documento"
                placeholder="Ej: F001-001245"
                uppercase
              />

              <FormSelect
                control={form.control}
                name="payment_type"
                label="Tipo de Pago"
                placeholder="Seleccione tipo"
                options={PAYMENT_TYPES.map((pt) => ({
                  value: pt.value,
                  label: pt.label,
                }))}
              />

              <FormSelect
                control={form.control}
                name="currency"
                label="Moneda"
                placeholder="Seleccione moneda"
                options={CURRENCIES.map((c) => ({
                  value: c.value,
                  label: c.label,
                }))}
              />

              <DatePickerFormField
                control={form.control}
                name="issue_date"
                label="Fecha de Emisión"
                placeholder="Seleccione la fecha de emisión"
                dateFormat="dd/MM/yyyy"
              />

              <DatePickerFormField
                control={form.control}
                name="due_date"
                label="Fecha de Vencimiento"
                placeholder="Seleccione la fecha de vencimiento"
                dateFormat="dd/MM/yyyy"
              />

              {mode === "create" && (
                <div className="lg:col-span-2">
                  <FormSwitch
                    control={igvForm.control}
                    name="include_igv"
                    text="Los precios incluyen IGV"
                    textDescription="El precio unitario de los productos incluye el IGV (18%)"
                    autoHeight
                  />
                </div>
              )}

              <div className="md:col-span-2 lg:col-span-3">
                <FormField
                  control={form.control}
                  name="observations"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Observaciones</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Ingrese observaciones adicionales"
                          className="resize-none"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </GroupFormSection>

            {/* Costos Adicionales (flete, seguro, aduana, etc.) - misma UI en crear y editar */}
            <GroupFormSection
              title="Costos Adicionales (Opcional)"
              icon={Receipt}
              cols={{ sm: 1 }}
            >
              <div className="grid grid-cols-12 gap-2 p-3 bg-muted/30 rounded-lg items-end">
                <div className="col-span-7">
                  <FormItem>
                    <FormLabel>Descripción</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Ej: Flete internacional, Seguro, Aduana"
                        value={currentCost.description}
                        onChange={(e) =>
                          setCurrentCost((prev) => ({
                            ...prev,
                            description: e.target.value,
                          }))
                        }
                      />
                    </FormControl>
                  </FormItem>
                </div>

                <div className="col-span-3">
                  <FormItem>
                    <FormLabel>Monto</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        value={currentCost.total}
                        onChange={(e) =>
                          setCurrentCost((prev) => ({
                            ...prev,
                            total: e.target.value,
                          }))
                        }
                      />
                    </FormControl>
                  </FormItem>
                </div>

                <div className="col-span-2 flex gap-1">
                  <Button
                    type="button"
                    onClick={handleAddCost}
                    disabled={!currentCost.description || !currentCost.total}
                    className="h-9 flex-1 px-2"
                  >
                    {editingCostIndex !== null ? (
                      <>
                        <Pencil className="h-3 w-3 mr-1" />
                        <span className="text-xs">Actualizar</span>
                      </>
                    ) : (
                      <>
                        <Plus className="h-3 w-3 mr-1" />
                        <span className="text-xs">Agregar</span>
                      </>
                    )}
                  </Button>
                  {editingCostIndex !== null && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setEditingCostIndex(null);
                        setCurrentCost({ description: "", total: "" });
                      }}
                      className="h-9 px-2"
                    >
                      <span className="text-xs">X</span>
                    </Button>
                  )}
                </div>
              </div>

              {costs.length > 0 ? (
                <div className="border rounded-lg overflow-hidden mt-4">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>#</TableHead>
                        <TableHead>Descripción</TableHead>
                        <TableHead className="text-right">Monto</TableHead>
                        <TableHead className="w-16"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {costs.map((cost, index) => (
                        <TableRow key={index}>
                          <TableCell>{index + 1}</TableCell>
                          <TableCell>{cost.description}</TableCell>
                          <TableCell className="text-right">
                            {formatNumber(parseFloat(cost.total) || 0)}
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => handleEditCost(index)}
                                className="h-7 w-7"
                              >
                                <Pencil className="h-3 w-3" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => handleRemoveCost(index)}
                                className="h-7 w-7"
                              >
                                <Trash2 className="h-3 w-3 text-red-500" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                      <TableRow>
                        <TableCell colSpan={2} className="text-right font-bold">
                          TOTAL COSTOS ADICIONALES:
                        </TableCell>
                        <TableCell className="text-right font-bold text-primary">
                          {formatNumber(calculateCostsTotal())}
                        </TableCell>
                        <TableCell></TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground text-center py-2">
                  Sin costos adicionales. Agregue flete, seguro, aduana u
                  otros gastos de importación si corresponde.
                </p>
              )}
            </GroupFormSection>

            {/* Detalles */}
            {mode === "create" && (
              <GroupFormSection
                title="Detalles de la Compra"
                icon={Package}
                cols={{ sm: 1 }}
              >
                {/* Formulario de agregar/editar en una fila */}
                <div className="grid grid-cols-12 gap-2 p-3 bg-muted/30 rounded-lg items-end">
                  <div className="col-span-6">
                    <FormSelectAsync
                      control={detailTempForm.control}
                      name="temp_product_id"
                      label="Producto"
                      placeholder="Seleccione"
                      useQueryHook={useProduct}
                      defaultOption={
                        editingDetailIndex !== null &&
                        currentDetail.product_id &&
                        currentDetail.product_name
                          ? {
                              value: currentDetail.product_id,
                              label: currentDetail.product_name,
                            }
                          : undefined
                      }
                      mapOptionFn={(product: ProductResource) => ({
                        value: product.id.toString(),
                        label: product.name,
                        description: product.category_name,
                      })}
                      onValueChange={(_value, item) => {
                        setSelectedProduct(item);
                      }}
                    />
                  </div>

                  <div className="col-span-2">
                    <FormInput
                      control={detailTempForm.control}
                      name="temp_quantity"
                      label="Cantidad"
                      type="number"
                      min={1}
                      placeholder="1"
                    />
                  </div>

                  <div className="col-span-2">
                    <FormInput
                      control={detailTempForm.control}
                      name="temp_unit_price"
                      label="P. Unit."
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                    />
                  </div>

                  <div className="col-span-2 flex gap-1">
                    <Button
                      type="button"
                      onClick={handleAddDetail}
                      disabled={
                        !currentDetail.product_id ||
                        !(parseFloat(currentDetail.quantity) >= 1) ||
                        !currentDetail.unit_price
                      }
                      className="h-9 flex-1 px-2"
                    >
                      {editingDetailIndex !== null ? (
                        <>
                          <Pencil className="h-3 w-3 mr-1" />
                          <span className="text-xs">Actualizar</span>
                        </>
                      ) : (
                        <>
                          <Plus className="h-3 w-3 mr-1" />
                          <span className="text-xs">Agregar</span>
                        </>
                      )}
                    </Button>
                    {editingDetailIndex !== null && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setEditingDetailIndex(null);
                          setCurrentDetail({
                            product_id: "",
                            quantity: "",
                            unit_price: "",
                            tax: 0,
                            subtotal: 0,
                            total: 0,
                          });
                          detailTempForm.reset({
                            temp_product_id: "",
                            temp_quantity: "",
                            temp_unit_price: "",
                          });
                        }}
                        className="h-9 px-2"
                      >
                        <span className="text-xs">X</span>
                      </Button>
                    )}
                  </div>
                </div>

                {/* Tabla de detalles */}
                {details.length > 0 ? (
                  <div className="border rounded-lg overflow-hidden mt-4">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>#</TableHead>
                          <TableHead>Producto</TableHead>
                          <TableHead className="text-right">Cantidad</TableHead>
                          <TableHead className="text-right">P. Unit.</TableHead>
                          <TableHead className="text-right">Subtotal</TableHead>
                          <TableHead className="text-right">IGV</TableHead>
                          <TableHead className="text-right">Total</TableHead>
                          <TableHead className="w-16"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {details.map((detail, index) => (
                          <TableRow key={index}>
                            <TableCell>{index + 1}</TableCell>
                            <TableCell>{detail.product_name}</TableCell>
                            <TableCell className="text-right">
                              {detail.quantity}
                            </TableCell>
                            <TableCell className="text-right">
                              {isNaN(parseFloat(detail.unit_price))
                                ? detail.unit_price
                                : formatNumber(parseFloat(detail.unit_price))}
                            </TableCell>
                            <TableCell className="text-right">
                              {formatNumber(detail.subtotal)}
                            </TableCell>
                            <TableCell className="text-right">
                              {formatNumber(detail.tax ?? 0)}
                            </TableCell>
                            <TableCell className="text-right font-bold text-primary">
                              {formatNumber(detail.total)}
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-1">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleEditDetail(index)}
                                  className="h-7 w-7"
                                >
                                  <Pencil className="h-3 w-3" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleRemoveDetail(index)}
                                  className="h-7 w-7"
                                >
                                  <Trash2 className="h-3 w-3 text-red-500" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <EmptyState
                    title="No hay detalles agregados"
                    description="Complete el formulario arriba para agregar productos"
                    icon={ShoppingCart}
                  />
                )}
              </GroupFormSection>
            )}

            {/* Cuotas - Solo mostrar si es a crédito */}
            {(mode === "create" || regenInstallments) && showInstallments && (
              <GroupFormSection
                title={isLetter ? "Letras (Obligatorio)" : "Cuotas (Obligatorio)"}
                icon={CalendarDays}
                cols={{ sm: 1 }}
              >
                <div className="space-y-4">
                  {isLetter ? (
                    <>
                      <div className="grid grid-cols-1 gap-4 rounded-lg bg-muted p-4 md:grid-cols-3 lg:grid-cols-5">
                        <div className="flex flex-col gap-1">
                          <span className="text-sm font-medium">
                            Total de la compra
                          </span>
                          <span className="text-2xl font-bold tabular-nums">
                            {formatNumber(calculateDetailsTotal(), 2)}
                          </span>
                        </div>
                        <FormItem>
                          <FormLabel>Cantidad de letras</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min={1}
                              max={MAX_LETTERS}
                              placeholder="1"
                              value={letterCountText}
                              onChange={(e) => handleLetterCount(e.target.value)}
                            />
                          </FormControl>
                        </FormItem>
                        <FormItem>
                          <FormLabel>N° de la primera letra</FormLabel>
                          <FormControl>
                            <div className="flex">
                              <span className="inline-flex items-center rounded-l-md border border-r-0 bg-background px-3 text-sm text-muted-foreground">
                                {LETTER_PREFIX}
                              </span>
                              <Input
                                inputMode="numeric"
                                placeholder="001"
                                className="rounded-l-none tabular-nums"
                                value={letterStart}
                                onChange={(e) =>
                                  handleLetterStart(e.target.value)
                                }
                              />
                            </div>
                          </FormControl>
                        </FormItem>
                        <FormItem>
                          <FormLabel>Días entre letras</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min={1}
                              value={letterInterval}
                              onChange={(e) =>
                                handleLetterInterval(e.target.value)
                              }
                            />
                          </FormControl>
                        </FormItem>
                        <div className="flex flex-col gap-1">
                          <span className="text-sm font-medium">
                            Total letras
                          </span>
                          <span
                            className={`text-2xl font-bold tabular-nums ${
                              installmentsMatchTotal()
                                ? "text-blue-600"
                                : "text-orange-600"
                            }`}
                          >
                            {formatNumber(calculateInstallmentsTotal(), 2)}
                          </span>
                          {!installmentsMatchTotal() && (
                            <span className="text-xs text-orange-600">
                              Diferencia:{" "}
                              {formatNumber(
                                calculateDetailsTotal() -
                                  calculateInstallmentsTotal(),
                                2,
                              )}
                            </span>
                          )}
                        </div>
                      </div>

                      {installments.length > 0 ? (
                        <div className="overflow-hidden rounded-lg border">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead className="w-10">#</TableHead>
                                <TableHead>N° de letra</TableHead>
                                <TableHead>Vencimiento</TableHead>
                                <TableHead className="text-right">
                                  Monto
                                </TableHead>
                                <TableHead className="w-12" />
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {installments.map((inst, index) => (
                                <TableRow key={index}>
                                  <TableCell className="text-muted-foreground">
                                    {index + 1}
                                  </TableCell>
                                  <TableCell>
                                    {editingLetterIndex === index ? (
                                      <div className="flex w-40">
                                        <span className="inline-flex items-center rounded-l-md border border-r-0 bg-background px-2 text-sm text-muted-foreground">
                                          {LETTER_PREFIX}
                                        </span>
                                        <Input
                                          autoFocus
                                          inputMode="numeric"
                                          className="h-9 rounded-l-none tabular-nums"
                                          value={(
                                            inst.letter_number ?? ""
                                          ).replace(/^LT-/, "")}
                                          onChange={(e) =>
                                            handleLetterNumber(
                                              index,
                                              e.target.value,
                                            )
                                          }
                                          onBlur={() =>
                                            setEditingLetterIndex(null)
                                          }
                                          onKeyDown={(e) => {
                                            if (
                                              e.key === "Enter" ||
                                              e.key === "Escape"
                                            ) {
                                              e.preventDefault();
                                              setEditingLetterIndex(null);
                                            }
                                          }}
                                        />
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        title="Clic para editar el número"
                                        className="rounded-md px-2 py-1 text-sm font-medium tabular-nums hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary"
                                        onClick={() =>
                                          setEditingLetterIndex(index)
                                        }
                                      >
                                        {inst.letter_number || "Sin número"}
                                      </button>
                                    )}
                                  </TableCell>
                                  <TableCell>
                                    <DatePicker
                                      value={inst.due_date}
                                      onChange={(date) =>
                                        handleLetterField(index, {
                                          due_date: date
                                            ? format(date, "yyyy-MM-dd")
                                            : "",
                                        })
                                      }
                                      placeholder="Seleccione fecha"
                                    />
                                  </TableCell>
                                  <TableCell>
                                    <Input
                                      type="number"
                                      step="0.01"
                                      className="text-right tabular-nums"
                                      value={inst.amount}
                                      onChange={(e) =>
                                        handleLetterAmount(index, e.target.value)
                                      }
                                    />
                                  </TableCell>
                                  <TableCell>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      onClick={() => handleRemoveLetter(index)}
                                    >
                                      <Trash2 className="h-4 w-4 text-red-500" />
                                    </Button>
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      ) : (
                        <EmptyState
                          title="Aún no hay letras"
                          description="Agregue productos para generar las letras automáticamente"
                          icon={CalendarDays}
                        />
                      )}
                    </>
                  ) : (
                  <>
                  <div
                    className={`grid grid-cols-1 gap-4 p-4 bg-muted rounded-lg ${
                      isLetter ? "md:grid-cols-4" : "md:grid-cols-3"
                    }`}
                  >
                    {isLetter ? (
                      <>
                        <FormItem>
                          <FormLabel>N° de Letra</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="LT-0001"
                              value={currentInstallment.letter_number ?? ""}
                              onChange={(e) =>
                                setCurrentInstallment((prev) => ({
                                  ...prev,
                                  letter_number: e.target.value,
                                }))
                              }
                            />
                          </FormControl>
                        </FormItem>

                        <div className="flex flex-col gap-2">
                          <FormLabel>Fecha de Vencimiento</FormLabel>
                          <DatePicker
                            value={currentInstallment.due_date}
                            onChange={(date) =>
                              setCurrentInstallment((prev) => ({
                                ...prev,
                                due_date: date ? format(date, "yyyy-MM-dd") : "",
                              }))
                            }
                            placeholder="Seleccione fecha"
                          />
                        </div>
                      </>
                    ) : (
                      <FormItem>
                        <FormLabel>Días de Vencimiento</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="0"
                            value={currentInstallment.due_days}
                            onChange={(e) =>
                              setCurrentInstallment((prev) => ({
                                ...prev,
                                due_days: e.target.value,
                              }))
                            }
                          />
                        </FormControl>
                      </FormItem>
                    )}

                    <FormItem>
                      <FormLabel>Monto</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          value={currentInstallment.amount}
                          onChange={(e) =>
                            setCurrentInstallment((prev) => ({
                              ...prev,
                              amount: e.target.value,
                            }))
                          }
                        />
                      </FormControl>
                    </FormItem>

                    <div className="flex items-end">
                      <Button
                        type="button"
                        variant="default"
                        onClick={handleAddInstallment}
                        disabled={!isCurrentInstallmentComplete}
                        className="w-full"
                      >
                        {editingInstallmentIndex !== null ? (
                          <Pencil className="h-4 w-4 mr-2" />
                        ) : (
                          <Plus className="h-4 w-4 mr-2" />
                        )}

                        {editingInstallmentIndex !== null
                          ? "Actualizar"
                          : "Agregar"}
                      </Button>
                    </div>
                  </div>

                  {installments.length > 0 ? (
                    <>
                      <div className="border rounded-lg overflow-hidden">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>{isLetter ? "Letra" : "Cuota #"}</TableHead>
                              <TableHead className="text-right">
                                {isLetter ? "Vencimiento" : "Días Vencimiento"}
                              </TableHead>
                              <TableHead className="text-right">
                                Monto
                              </TableHead>
                              <TableHead className="text-center">
                                Acciones
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {installments.map((inst, index) => (
                              <TableRow key={index}>
                                <TableCell>
                                  {isLetter
                                    ? inst.letter_number
                                    : `Cuota ${index + 1}`}
                                </TableCell>
                                <TableCell className="text-right">
                                  {isLetter
                                    ? inst.due_date
                                      ? format(
                                          parseLocalDate(inst.due_date),
                                          "dd/MM/yyyy",
                                        )
                                      : "-"
                                    : `${inst.due_days} días`}
                                </TableCell>
                                <TableCell className="text-right font-semibold">
                                  {formatNumber(parseFloat(inst.amount), 2)}
                                </TableCell>
                                <TableCell className="text-center">
                                  <div className="flex justify-center gap-2">
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      onClick={() =>
                                        handleEditInstallment(index)
                                      }
                                    >
                                      <Pencil className="h-4 w-4" />
                                    </Button>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      onClick={() =>
                                        handleRemoveInstallment(index)
                                      }
                                    >
                                      <Trash2 className="h-4 w-4 text-red-500" />
                                    </Button>
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))}
                            <TableRow>
                              <TableCell
                                colSpan={2}
                                className="text-right font-bold"
                              >
                                TOTAL CUOTAS:
                              </TableCell>
                              <TableCell className="text-right font-bold text-lg text-blue-600">
                                {formatNumber(
                                  calculateInstallmentsTotal(),
                                  2,
                                )}
                              </TableCell>
                              <TableCell></TableCell>
                            </TableRow>
                          </TableBody>
                        </Table>
                      </div>
                      {/* Advertencia de validación */}
                      {!installmentsMatchTotal() && (
                        <div className="p-4 bg-orange-50 dark:bg-orange-950 border border-orange-200 dark:border-orange-800 rounded-lg">
                          <p className="text-sm text-orange-800 dark:text-orange-200 font-semibold">
                            ⚠️ El total de cuotas (
                            {formatNumber(calculateInstallmentsTotal())}) debe
                            ser igual al total de la compra (
                            {formatNumber(calculateDetailsTotal())})
                          </p>
                        </div>
                      )}
                    </>
                  ) : (
                    <EmptyState
                      title="No hay cuotas agregadas"
                      description="Agregue las cuotas de pago para esta compra a crédito"
                      icon={CalendarDays}
                    />
                  )}
                  </>
                  )}
                </div>
              </GroupFormSection>
            )}

            {/* Detalles en modo edit */}
            {mode === "edit" && (
              <GroupFormSection
                title="Detalles de la Compra"
                icon={Package}
                cols={{ sm: 1 }}
              >
                <div className="space-y-4">
                  <div className="flex justify-end">
                    <Button onClick={handleAddDetailEdit} type="button">
                      <Plus className="h-4 w-4 mr-2" />
                      Agregar Detalle
                    </Button>
                  </div>
                  <PurchaseDetailTable
                    purchaseId={purchaseId}
                    onEdit={handleEditDetailEdit}
                    onRefresh={onRefreshDetails || (() => {})}
                  />
                </div>
              </GroupFormSection>
            )}

            {/* Cuotas en modo edit */}
            {mode === "edit" && !regenInstallments && (
              <GroupFormSection
                title={isLetterPurchase ? "Letras" : "Cuotas"}
                icon={CalendarDays}
                cols={{ sm: 1 }}
              >
                <div className="space-y-4">
                  <div className="flex justify-end">
                    <Button onClick={handleAddInstallmentEdit} type="button">
                      <Plus className="h-4 w-4 mr-2" />
                      {isLetterPurchase
                        ? "Agregar Letra"
                        : "Agregar Cuota"}
                    </Button>
                  </div>
                  <PurchaseInstallmentTable
                    installments={installmentsFromStore}
                    onEdit={handleEditInstallmentEdit}
                    onRefresh={onRefreshInstallments || (() => {})}
                    isCashPayment={purchase?.payment_type === "CONTADO"}
                    isLetter={isLetterPurchase}
                  />
                </div>
              </GroupFormSection>
            )}
          </div>

          {/* Columna derecha: Resumen - sticky */}
          <PurchaseSummary
            form={form}
            mode={mode}
            isSubmitting={isSubmitting}
            warehouses={warehouses}
            details={summaryDetails}
            installments={summaryInstallments}
            calculateSubtotalTotal={calculateSummarySubtotalTotal}
            calculateTaxTotal={calculateSummaryTaxTotal}
            calculateDetailsTotal={calculateSummaryDetailsTotal}
            installmentsMatchTotal={installmentsMatchTotal}
            selectedSupplier={selectedSupplier}
            onCancel={onCancel}
            selectedPaymentType={selectedPaymentType}
            costsTotal={calculateCostsTotal()}
          />
        </div>
      </form>

      {/* Modal para crear nuevo proveedor */}
      <SupplierCreateModal
        open={isSupplierModalOpen}
        onClose={() => setIsSupplierModalOpen(false)}
        onSupplierCreated={handleSupplierCreated}
      />

      {/* Modal para crear nuevo almacén */}
      <WarehouseCreateModal
        open={isWarehouseModalOpen}
        onClose={() => setIsWarehouseModalOpen(false)}
        onWarehouseCreated={handleWarehouseCreated}
      />

      {/* Modales para modo edit */}
      {mode === "edit" && purchaseId && (
        <>
          {isDetailModalOpen && (
            <PurchaseDetailModal
              open={isDetailModalOpen}
              onClose={handleDetailModalClose}
              purchaseId={purchaseId}
              detailId={editingDetailId}
            />
          )}

          {isInstallmentModalOpen && (
            <PurchaseInstallmentModal
              open={isInstallmentModalOpen}
              onClose={handleInstallmentModalClose}
              purchaseId={purchaseId}
              installmentId={editingInstallmentId}
              isLetter={isLetterPurchase}
            />
          )}
        </>
      )}
    </Form>
  );
};
