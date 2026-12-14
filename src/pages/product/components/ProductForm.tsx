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
import { FormInput } from "@/components/FormInput";
import {
  productSchemaCreate,
  productSchemaUpdate,
  type ProductSchema,
} from "../lib/product.schema";
import { Loader, Upload, X, FileText, Plus, Package, File } from "lucide-react";
import { FormSelect } from "@/components/FormSelect";
import { FormSwitch } from "@/components/FormSwitch";
import { GroupFormSection } from "@/components/GroupFormSection";
import type { ProductResource } from "../lib/product.interface";
import type { CategoryResource } from "@/pages/category/lib/category.interface";
import type { BrandResource } from "@/pages/brand/lib/brand.interface";
import type { UnitResource } from "@/pages/unit/lib/unit.interface";
import { useState, useRef } from "react";
import { Badge } from "@/components/app/badge";
import { useProductStore } from "../lib/product.store";
import { successToast, errorToast } from "@/lib/core.function";
import type { ProductTypeResource } from "@/pages/product-type/lib/product-type.interface";
import UnitModal from "@/pages/unit/components/UnitModal";
import ProductTypeModal from "@/pages/product-type/components/ProductTypeModal";
import { useUnit } from "@/pages/unit/lib/unit.hook";
import { useProductType } from "@/pages/product-type/lib/product-type.hook";
import { useCategory } from "@/pages/category/lib/category.hook";
import { useBrand } from "@/pages/brand/lib/brand.hook";
import BrandModal from "@/pages/brand/components/BrandModal";
import { BRAND } from "@/pages/brand/lib/brand.interface";
import { useQueryClient } from "@tanstack/react-query";
import { FormSelectAsync } from "@/components/FormSelectAsync";

interface ProductFormProps {
  defaultValues: Partial<ProductSchema>;
  onSubmit: (data: any) => void;
  onCancel?: () => void;
  isSubmitting?: boolean;
  mode?: "create" | "edit";
  units: UnitResource[];
  product?: ProductResource;
}

export const ProductForm = ({
  onCancel,
  defaultValues,
  onSubmit,
  isSubmitting = false,
  mode = "create",
  units,
  product,
}: ProductFormProps) => {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [existingFiles, setExistingFiles] = useState<string[]>(
    product?.technical_sheet || [],
  );
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { deleteTechnicalSheet } = useProductStore();

  // Modal states
  const [isProductTypeModalOpen, setIsProductTypeModalOpen] = useState(false);
  const [isUnitModalOpen, setIsUnitModalOpen] = useState(false);
  const [isBrandModalOpen, setIsBrandModalOpen] = useState(false);
  const queryClient = useQueryClient();

  // Refetch hooks
  const { refetch: refetchProductTypes } = useProductType();
  const { refetch: refetchUnits } = useUnit();

  const form = useForm({
    resolver: zodResolver(
      mode === "create" ? productSchemaCreate : productSchemaUpdate,
    ),
    defaultValues: {
      ...defaultValues,
    },
    mode: "onChange",
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setSelectedFiles((prev) => [...prev, ...files]);

    // Update form value
    const currentFiles = form.getValues("technical_sheet") || [];
    form.setValue("technical_sheet", [...currentFiles, ...files]);
  };

  const removeSelectedFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));

    // Update form value
    const currentFiles = form.getValues("technical_sheet") || [];
    form.setValue(
      "technical_sheet",
      currentFiles.filter((_, i) => i !== index),
    );
  };

  const removeExistingFile = async (fileUrl: string) => {
    if (!product) return;

    try {
      await deleteTechnicalSheet(product.id, { value: fileUrl });
      setExistingFiles((prev) => prev.filter((url) => url !== fileUrl));
      successToast("Ficha técnica eliminada exitosamente");
    } catch (error) {
      errorToast("Error al eliminar la ficha técnica");
    }
  };

  const getFileName = (url: string) => {
    return url.split("/").pop() || "Archivo";
  };

  const openFileDialog = () => {
    fileInputRef.current?.click();
  };

  // Opciones precargadas para mostrar el valor actual al editar,
  // sin depender de que el item exista en la primera página del listado.
  const categoryDefaultOption =
    product?.category_id
      ? {
          value: product.category_id.toString(),
          label: product.category_name,
        }
      : undefined;
  const brandDefaultOption =
    product?.brand_id
      ? { value: product.brand_id.toString(), label: product.brand_name }
      : undefined;
  const productTypeDefaultOption =
    product?.product_type_id
      ? {
          value: product.product_type_id.toString(),
          label: product.product_type_name,
        }
      : undefined;

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-6 w-full grid grid-cols-1 md:grid-cols-2 gap-4"
      >
        {/* Información Básica */}
        <GroupFormSection
          title="Información Básica"
          icon={Package}
          cols={{ sm: 1, md: 2 }}
        >
          <div className="md:col-span-2">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nombre del Producto</FormLabel>
                  <FormControl>
                    <Input placeholder="Ej: Producto de ejemplo" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormSelectAsync
            control={form.control}
            name="category_id"
            label="Categoría"
            placeholder="Seleccione una categoría"
            required
            useQueryHook={useCategory}
            mapOptionFn={(category: CategoryResource) => ({
              value: category.id.toString(),
              label: category.name,
              description: category.code,
            })}
            defaultOption={categoryDefaultOption}
          />

          <div className="flex gap-2 items-end">
            <div className="flex-1 truncate">
              <FormSelectAsync
                control={form.control}
                name="product_type_id"
                label="Tipo de Producto"
                placeholder="Seleccione el tipo"
                required
                useQueryHook={useProductType}
                mapOptionFn={(productType: ProductTypeResource) => ({
                  value: productType.id.toString(),
                  label: productType.name,
                  description: productType.code,
                })}
                defaultOption={productTypeDefaultOption}
              />
            </div>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setIsProductTypeModalOpen(true)}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex gap-2 items-end">
            <div className="flex-1 truncate">
              <FormSelectAsync
                control={form.control}
                name="brand_id"
                label="Marca"
                placeholder="Seleccione una marca"
                required
                useQueryHook={useBrand}
                mapOptionFn={(brand: BrandResource) => ({
                  value: brand.id.toString(),
                  label: brand.name,
                })}
                defaultOption={brandDefaultOption}
              />
            </div>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setIsBrandModalOpen(true)}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex gap-2 items-end">
            <div className="flex-1 truncate">
              <FormSelect
                control={form.control}
                name="unit_id"
                label="Unidad"
                placeholder="Seleccione una unidad"
                options={units.map((unit) => ({
                  value: unit.id.toString(),
                  label: unit.name,
                }))}
              />
            </div>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setIsUnitModalOpen(true)}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          <FormInput
            control={form.control}
            name="weight"
            label="Peso"
            placeholder="Ingrese el peso"
            type="number"
            step="0.001"
          />

          <FormInput
            control={form.control}
            name="costs.PEN"
            label="Costo (S/)"
            placeholder="Ingrese el costo en soles"
            type="number"
            step="0.0001"
          />

          <FormInput
            control={form.control}
            name="costs.USD"
            label="Costo (US$)"
            placeholder="Ingrese el costo en dólares"
            type="number"
            step="0.0001"
          />

          <FormInput
            control={form.control}
            name="costs.EUR"
            label="Costo (€)"
            placeholder="Ingrese el costo en euros"
            type="number"
            step="0.0001"
          />

          <FormSwitch
            control={form.control}
            name="is_igv"
            label="IGV"
            text={form.watch("is_igv") ? "Incluye IGV" : "No incluye IGV"}
          />

          <div className="md:col-span-2">
            <FormField
              control={form.control}
              name="observations"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Observaciones</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Observaciones del producto"
                      className="resize-none"
                      rows={3}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </GroupFormSection>

        {/* Fichas Técnicas */}
        <GroupFormSection
          title="Fichas Técnicas"
          icon={File}
          cols={{ sm: 1 }}
          headerExtra={
            <Button type="button" variant="outline" onClick={openFileDialog}>
              <Upload className="h-4 w-4 mr-2" />
              Agregar Archivos
            </Button>
          }
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={handleFileChange}
            className="hidden"
          />

          {/* Existing Files */}
          {existingFiles.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">
                Archivos existentes:
              </p>
              {existingFiles.map((fileUrl, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-2 border rounded-lg"
                >
                  <div className="flex items-center space-x-2">
                    <FileText className="h-4 w-4 text-blue-500" />
                    <span className="text-sm">{getFileName(fileUrl)}</span>
                    <Badge variant="secondary" className="text-xs">
                      Existente
                    </Badge>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => removeExistingFile(fileUrl)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          {/* Selected Files */}
          {selectedFiles.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">
                Archivos seleccionados:
              </p>
              {selectedFiles.map((file, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-2 border rounded-lg"
                >
                  <div className="flex items-center space-x-2">
                    <FileText className="h-4 w-4 text-green-500" />
                    <span className="text-sm">{file.name}</span>
                    <Badge variant="default" className="text-xs">
                      Nuevo
                    </Badge>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => removeSelectedFile(index)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          {existingFiles.length === 0 && selectedFiles.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <Upload className="h-8 w-8 mx-auto mb-2" />
              <p>No hay archivos seleccionados</p>
              <p className="text-sm">
                Haga clic en "Agregar Archivos" para subir fichas técnicas
              </p>
            </div>
          )}
        </GroupFormSection>

        <div className="flex gap-4 w-full justify-end col-span-full">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancelar
          </Button>

          <Button type="submit" disabled={isSubmitting}>
            <Loader
              className={`mr-2 h-4 w-4 ${!isSubmitting ? "hidden" : ""}`}
            />
            {isSubmitting ? "Guardando" : "Guardar"}
          </Button>
        </div>
      </form>

      {/* CRUD Modals */}
      {isProductTypeModalOpen && (
        <ProductTypeModal
          open={isProductTypeModalOpen}
          onClose={() => {
            setIsProductTypeModalOpen(false);
            refetchProductTypes();
          }}
          title="Nuevo Tipo de Producto"
          mode="create"
        />
      )}

      {isBrandModalOpen && (
        <BrandModal
          open={isBrandModalOpen}
          onClose={() => {
            setIsBrandModalOpen(false);
            queryClient.invalidateQueries({ queryKey: [BRAND.QUERY_KEY] });
          }}
          title="Nueva Marca"
          mode="create"
        />
      )}

      {isUnitModalOpen && (
        <UnitModal
          open={isUnitModalOpen}
          onClose={() => {
            setIsUnitModalOpen(false);
            refetchUnits();
          }}
          title="Nueva Unidad"
          mode="create"
        />
      )}
    </Form>
  );
};
