import { toLocalDateString } from "@/lib/utils";
import GeneralSheet from "@/components/GeneralSheet";
  import { calcItemAmounts, roundTo8 } from "@/lib/saleCalculations";
  import { Button } from "@/components/app/button";
  import { FormSelect } from "@/components/FormSelect";
  import { FormInput } from "@/components/FormInput";
  import { FormSwitch } from "@/components/FormSwitch";
  import { useForm } from "react-hook-form";
  import { Pencil, Plus, History, Package } from "lucide-react";
  import type { ProductResource } from "@/pages/product/lib/product.interface";
  import { useEffect, useRef, useState } from "react";
  import { useAllProductPriceCategories } from "@/pages/product-price-category/lib/product-price-category.hook";
  import { useProductPrices } from "@/pages/product/lib/product-price.hook";
  import { FormSelectAsync } from "@/components/FormSelectAsync";
  import { useProduct } from "@/pages/product/lib/product.hook";
  import { ProductHistoryDialog } from "./ProductHistoryDialog";
  import { ProductStockDialog } from "./ProductStockDialog";
  import { GeneralModal } from "@/components/GeneralModal";
  import { ProductForm } from "@/pages/product/components/ProductForm";
  import { useProductStore } from "@/pages/product/lib/product.store";
  import { useAllUnits } from "@/pages/unit/lib/unit.hook";
  import { successToast, errorToast } from "@/lib/core.function";
  import { useQueryClient } from "@tanstack/react-query";
  import { PRODUCT } from "@/pages/product/lib/product.interface";
  import { useSunatExchangeRate } from "../lib/quotation.hook";

  interface AddProductSheetProps {
    open: boolean;
    onClose: () => void;
    onAdd: (detail: ProductDetail) => void;
    editingDetail?: ProductDetail | null;
    editIndex?: number | null;
    onEdit?: (detail: ProductDetail, index: number) => void;
    currency: string;
    customerId?: number;
    hasIgv?: boolean;
  }

  export interface ProductDetail {
    product_id: string;
    product_name: string;
    is_igv: boolean;
    quantity: string;
    unit_price: string; // Siempre precio SIN IGV
    unit_price_igv: string; // Siempre precio CON IGV
    purchase_price: string;
    description?: string;
    subtotal: number;
    tax: number;
    total: number;
    currency?: string;
  }

  export const AddProductSheet = ({
    open,
    onClose,
    onAdd,
    editingDetail = null,
    editIndex = null,
    onEdit,
    currency,
    customerId,
    hasIgv = true,
  }: AddProductSheetProps) => {
    const isEditMode = editingDetail !== null && editIndex !== null;
    const taxMultiplier = hasIgv ? 1.18 : 1;

    const form = useForm({
      defaultValues: {
        product_id: "",
        price_category_id: "",
        is_igv: false,
        convert_currency: false,
        quantity: "",
        unit_value: "", // Valor unitario (sin IGV)
        unit_price: "", // Precio unitario (con IGV)
        purchase_price: "0",
        description: "",
      },
    });

    const [calculatedValues, setCalculatedValues] = useState({
      subtotal: 0,
      tax: 0,
      total: 0,
    });

    const [lastSetPrice, setLastSetPrice] = useState<string | null>(null);
    // Precisión completa del valor unitario (sin IGV) para enviar al backend
    const fullPrecisionUnitValue = useRef<number | null>(null);

    const today = toLocalDateString();
    const { data: exchangeRateData } = useSunatExchangeRate(today);
    const EXCHANGE_RATE = exchangeRateData?.venta || 3.80;

    const productId = form.watch("product_id");
    const priceCategoryId = form.watch("price_category_id");
    const isIgv = form.watch("is_igv");
    const quantity = form.watch("quantity");
    const unitValue = form.watch("unit_value");
    const unitPrice = form.watch("unit_price");
    const convertCurrency = form.watch("convert_currency");
    const isCotizationSoles = currency === "PEN" || currency === "S/" || String(currency).toLowerCase().includes("soles");

    // Cargar categorías de precio
    const { data: priceCategories } = useAllProductPriceCategories();

    // Cargar precios del producto seleccionado
    const { data: productPricesData } = useProductPrices({
      productId: parseInt(productId) || 0,
    });

    // Función para formatear número sin ceros innecesarios (8 decimales para precisión de precios)
    const formatNumber = (num: number): string => {
      return parseFloat(num.toFixed(8)).toString();
    };


    // Autocompletar precio cuando se selecciona categoría de precio o moneda
    useEffect(() => {
      if (priceCategoryId && productPricesData && currency) {
        const selectedPrice = productPricesData.find(
          (price) => price.category_id === parseInt(priceCategoryId),
        );

        if (selectedPrice) {
          let priceValue: number = 0;

          if (selectedPrice.prices) {
            priceValue = selectedPrice.prices[currency] ?? 0;
          }

          if (priceValue.toString() !== lastSetPrice) {
            fullPrecisionUnitValue.current = priceValue / taxMultiplier;
            form.setValue("unit_price", formatNumber(priceValue));
            form.setValue("unit_value", formatNumber(priceValue / taxMultiplier));
            setLastSetPrice(priceValue.toString());
          }
        }
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [priceCategoryId, currency, productPricesData]);

    // Cargar datos cuando se abre el sheet
    useEffect(() => {
      if (open) {
        setLastSetPrice(null);
        setSelectedProduct(null);
        setShowHistory(false);
        setShowStock(false);

        if (editingDetail) {
          // unit_price_igv siempre es el precio CON IGV
          // Si unit_price_igv es 0, calcularlo desde unit_price (datos legados)
          let igvPrice = parseFloat(editingDetail.unit_price_igv) || 0;
          if (igvPrice === 0) {
            const basePrice = parseFloat(editingDetail.unit_price) || 0;
            igvPrice = editingDetail.is_igv ? basePrice : roundTo8(basePrice * taxMultiplier);
          }
          const unitPriceField = igvPrice > 0 ? String(igvPrice) : "";
          const unitValueField = igvPrice > 0 ? formatNumber(igvPrice / taxMultiplier) : "";
          fullPrecisionUnitValue.current = igvPrice > 0 ? igvPrice / taxMultiplier : null;

          form.reset({
            product_id: String(editingDetail.product_id),
            price_category_id: "",
            is_igv: hasIgv && editingDetail.is_igv,
            convert_currency: false,
            quantity: Number(editingDetail.quantity).toString(),
            unit_value: unitValueField,
            unit_price: unitPriceField,
            purchase_price: editingDetail.purchase_price ?? "0",
            description: editingDetail.description || "",
          });
        } else {
          fullPrecisionUnitValue.current = null;
          form.reset({
            product_id: "",
            price_category_id: "",
            is_igv: false,
            quantity: "",
            unit_value: "",
            unit_price: "",
            purchase_price: "0",
            description: "",
          });
        }
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    // Reset lastSetPrice cuando cambia el producto
    useEffect(() => {
      setLastSetPrice(null);
    }, [productId]);

    // Calcular valores: total = qty × precio_con_igv, subtotal = total/1.18, igv = total - subtotal
  useEffect(() => {
    const qty = parseFloat(quantity) || 0;
    const typedUnitPrice = parseFloat(String(unitPrice)) || 0;

    if (qty > 0 && typedUnitPrice > 0) {
      // Convertimos el precio tipeado a la moneda base de la cotización
      let finalPriceIgv = typedUnitPrice;
      if (convertCurrency) {
        finalPriceIgv = isCotizationSoles
          ? typedUnitPrice * EXCHANGE_RATE // Ingresó $, lo pasamos a S/ (Multiplica)
          : typedUnitPrice / EXCHANGE_RATE; // Ingresó S/, lo pasamos a $ (Divide)
      }

      const vUnit = finalPriceIgv / taxMultiplier;
      const { total, subtotal, igv: tax } = calcItemAmounts(qty, vUnit, hasIgv);
      setCalculatedValues({ subtotal, tax, total });
    } else {
      setCalculatedValues({ subtotal: 0, tax: 0, total: 0 });
    }
  }, [quantity, unitPrice, convertCurrency, EXCHANGE_RATE, isCotizationSoles]);

    const [selectedProduct, setSelectedProduct] =
      useState<ProductResource | null>(null);

    // Nombre del producto a mostrar en los diálogos de historial/stock.
    // Si el usuario ya cambió de producto en el combo, usamos selectedProduct;
    // si aún no lo tocó (caso "editar" un ítem existente), caemos al nombre
    // que ya traía el detalle que se está editando.
    const displayedProductName =
      selectedProduct?.id?.toString() === productId
        ? selectedProduct.name
        : editingDetail?.product_id === productId
          ? editingDetail.product_name
          : undefined;

    const [showHistory, setShowHistory] = useState(false);
    const [showStock, setShowStock] = useState(false);
    const [showCreateProductModal, setShowCreateProductModal] = useState(false);

    // Hooks para crear producto
    const { createProduct, isSubmitting: isCreatingProduct } = useProductStore();
    const { data: units } = useAllUnits();
    const queryClient = useQueryClient();

    const handleSave = () => {
      const formData = form.getValues();

      if (!formData.product_id || !formData.quantity || !formData.unit_value) {
        return;
      }

      const selectedProductMatches =
        selectedProduct?.id?.toString() === formData.product_id;
      const productName = selectedProductMatches
        ? selectedProduct.name
        : editingDetail?.product_name;
      if (!productName) return;
      const typedUnitPrice = parseFloat(String(formData.unit_price)) || 0;
      let finalPriceIgv = typedUnitPrice;
      if (formData.convert_currency) {
      finalPriceIgv = isCotizationSoles
        ? typedUnitPrice * EXCHANGE_RATE
        : typedUnitPrice / EXCHANGE_RATE;
    } 
    const sentUnitPriceIgv = formatNumber(finalPriceIgv);
    const sentUnitPrice = formatNumber(finalPriceIgv / taxMultiplier);

      const finalCurrency = formData.convert_currency ? "USD" : currency;

      const detail: ProductDetail = {
        product_id: formData.product_id,
        product_name: productName,
        is_igv: hasIgv && isIgv,
        quantity: Number(formData.quantity).toString(),
        unit_price: sentUnitPrice,
        unit_price_igv: sentUnitPriceIgv,
        purchase_price: formData.purchase_price ?? "0",
        description: formData.description || "",
        subtotal: calculatedValues.subtotal,
        tax: calculatedValues.tax,
        total: calculatedValues.total,
        currency: finalCurrency,
      };

      if (isEditMode && onEdit && editIndex !== null) {
        onEdit(detail, editIndex);
        setSelectedProduct(null);
        onClose();
      } else {
        onAdd(detail);
        form.reset({
          product_id: "",
          price_category_id: "",
          is_igv: false,
          quantity: "",
          unit_value: "",
          unit_price: "",
          purchase_price: "0",
          description: "",
        });
        setCalculatedValues({ subtotal: 0, tax: 0, total: 0 });
        setSelectedProduct(null);
      }
    };

    const handleCreateProduct = async (data: any) => {
      try {
        await createProduct(data);
        successToast("Producto creado exitosamente");
        await queryClient.invalidateQueries({ queryKey: [PRODUCT.QUERY_KEY] });
        setShowCreateProductModal(false);
      } catch (error) {
        errorToast("Error al crear el producto");
      }
    };

    return (
      <GeneralSheet
        open={open}
        onClose={onClose}
        title={isEditMode ? "Editar Producto" : "Agregar Producto"}
        subtitle="Complete los datos del producto"
        icon="Package"
        size="xl"
        modal={false}
        preventAutoClose={!isEditMode}
      >
        <div className="flex flex-col gap-4">
          <div className="flex gap-2 items-end">
            <div className="flex-1 min-w-0">
              <FormSelectAsync
                control={form.control}
                name="product_id"
                label="Producto"
                useQueryHook={useProduct}
                mapOptionFn={(product: ProductResource) => ({
                  value: product.id.toString(),
                  label: product.name,
                  description: product.category_name,
                })}
                placeholder="Seleccionar producto"
                onValueChange={(_value, item) => {
                  setSelectedProduct(item ?? null);
                }}
                preloadItemId={
                  editingDetail ? String(editingDetail.product_id) : undefined
                }
                defaultOption={
                  editingDetail
                    ? {
                        value: String(editingDetail.product_id),
                        label: editingDetail.product_name,
                      }
                    : undefined
                }
              />
            </div>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-10 w-10 shrink-0"
              onClick={() => setShowCreateProductModal(true)}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          {productId && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowHistory(true)}
                  className="gap-2"
                >
                  <History className="h-4 w-4" />
                  Historial
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowStock(true)}
                  className="gap-2"
                >
                  <Package className="h-4 w-4" />
                  Ver Stock
                </Button>
              </div>
            </>
          )}

          <div className="grid grid-cols-2 gap-4">
            {priceCategories && priceCategories.length > 0 && (
              <FormSelect
                control={form.control}
                name="price_category_id"
                label="Categoría de Precio (opcional)"
                options={priceCategories.map((cat) => ({
                  value: cat.id.toString(),
                  label: cat.name,
                }))}
                placeholder="Seleccionar categoría"
              />
            )}

            <FormInput
              control={form.control}
              name="quantity"
              label="Cantidad"
              type="number"
              step="0.0001"
              placeholder="0.00"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-muted/30 p-3 rounded-lg border">
            {hasIgv && (
              <FormSwitch
                control={form.control}
                name="is_igv"
                text="Precio incluye IGV"
                textDescription="Activo: el valor ingresado es el precio con IGV. Inactivo: es el valor sin IGV."
                autoHeight
              />
            )}
            <FormSwitch
            control={form.control}
            name="convert_currency"
            text={isCotizationSoles ? "Convertir Dólares a Soles" : "Convertir Soles a Dólares"}
            textDescription={`TC actual: ${EXCHANGE_RATE}`}
            autoHeight
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormInput
              control={form.control}
              name="unit_value"
              label={hasIgv ? "Valor Unitario (sin IGV)" : "Valor Unitario"}
              type="number"
              step="0.0001"
              placeholder="0.00"
              className={hasIgv && isIgv ? "border-dashed opacity-60" : "border-primary"}
              onAfterChange={(val) => {
                const v = parseFloat(String(val));
                if(!isNaN(v) && v>0){
                  fullPrecisionUnitValue.current = v;
                  form.setValue("unit_price", formatNumber(v * taxMultiplier))
                }
                 else if (val === "") {
                  fullPrecisionUnitValue.current = null;
                  form.setValue("unit_price", "");
                }
              }}
            />

            <FormInput
              control={form.control}
              name="unit_price"
              label={hasIgv ? "Precio Unitario (con IGV)" : "Precio Unitario"}
              type="number"
              step="0.0001"
              placeholder="0.00"
              className={hasIgv && !isIgv ? "border-dashed opacity-60" : "border-primary"}
              onAfterChange={(val) => {
                const p = parseFloat(String(val));
              if (!isNaN(p) && p > 0) {
                fullPrecisionUnitValue.current = p / taxMultiplier;
                form.setValue("unit_value", formatNumber(p / taxMultiplier));
              } else if (val === "") {
                fullPrecisionUnitValue.current = null;
                form.setValue("unit_value", "");
              }
              }}
            />
          </div>

          <FormInput
            control={form.control}
            name="description"
            label="Descripción"
            placeholder="Descripción del producto (opcional)"
          />

          {calculatedValues.total > 0 && (
          <div className="p-4 bg-muted rounded-lg space-y-2">
            <div className="flex justify-between text-sm">
              <span>Subtotal:</span>
              <span className="font-medium">
                {isCotizationSoles ? "S/" : "$"} {calculatedValues.subtotal.toFixed(4)}
              </span>
            </div>
            {hasIgv && (
              <div className="flex justify-between text-sm">
                <span>IGV (18%):</span>
                <span className="font-medium">
                  {isCotizationSoles ? "S/" : "$"} {calculatedValues.tax.toFixed(4)}
                </span>
              </div>
            )}
            <div className="flex justify-between text-base font-bold pt-2 border-t">
              <span>Total:</span>
              <span>
                {isCotizationSoles ? "S/" : "$"} {calculatedValues.total.toFixed(4)}
              </span>
            </div>
          </div>
        )}
          <div className="flex gap-4 justify-end pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={handleSave}
              disabled={!productId || !quantity || !unitValue}
            >
              {isEditMode ? (
                <Pencil className="mr-2 h-4 w-4" />
              ) : (
                <Plus className="mr-2 h-4 w-4" />
              )}
              {isEditMode ? "Actualizar Producto" : "Agregar Producto"}
            </Button>
          </div>
        </div>

        {/* Dialog de historial de ventas */}
        {productId && displayedProductName && (
          <>
            <ProductHistoryDialog
              open={showHistory}
              onOpenChange={setShowHistory}
              productId={parseInt(productId)}
              productName={displayedProductName}
              customerId={customerId}
            />
            <ProductStockDialog
              open={showStock}
              onOpenChange={setShowStock}
              productId={parseInt(productId)}
              productName={displayedProductName}
            />
          </>
        )}

        {/* Modal para crear producto */}
        {showCreateProductModal && units && (
          <GeneralModal
            open={showCreateProductModal}
            onClose={() => setShowCreateProductModal(false)}
            title="Crear Nuevo Producto"
            subtitle="Complete los datos del nuevo producto"
            icon="Package"
            size="5xl"
          >
            <div
              onSubmit={(e) => {
                e.stopPropagation();
              }}
            >
              <ProductForm
                defaultValues={{
                  name: "",
                  category_id: "",
                  brand_id: "",
                  unit_id: "",
                  product_type_id: "",
                  is_igv: false,
                  observations: "",
                  technical_sheet: [],
                }}
                onSubmit={handleCreateProduct}
                onCancel={() => setShowCreateProductModal(false)}
                isSubmitting={isCreatingProduct}
                mode="create"
                units={units}
              />
            </div>
          </GeneralModal>
        )}
      </GeneralSheet>
    );
  };
