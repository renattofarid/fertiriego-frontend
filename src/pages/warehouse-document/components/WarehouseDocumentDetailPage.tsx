import { parseLocalDate } from "@/lib/utils";
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import FormWrapper from "@/components/FormWrapper";
import FormSkeleton from "@/components/FormSkeleton";
import { Badge } from "@/components/app/badge";
import { Button } from "@/components/app/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Pencil, CheckCircle, XCircle, FileText } from "lucide-react";
import { WAREHOUSE_DOCUMENT } from "../lib/warehouse-document.interface";
import type { WarehouseDocumentResource } from "../lib/warehouse-document.interface";
import {
  findWarehouseDocumentById,
  confirmWarehouseDocument,
  cancelWarehouseDocument,
} from "../lib/warehouse-document.actions";
import {
  getDocumentTypeLabel,
  getDocumentStatusVariant,
} from "../lib/warehouse-document.constants";
import { errorToast, successToast, matchCurrency } from "@/lib/core.function";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import TitleFormComponent from "@/components/TitleFormComponent";
import { GroupFormSection } from "@/components/GroupFormSection";

const { ROUTE } = WAREHOUSE_DOCUMENT;

export default function WarehouseDocumentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [document, setDocument] = useState<WarehouseDocumentResource | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [cancelId, setCancelId] = useState<number | null>(null);

  useEffect(() => {
    if (!id) {
      navigate(`/${ROUTE}`);
      return;
    }
    loadDocument();
  }, [id, navigate]);

  const loadDocument = async () => {
    if (!id) return;
    setIsLoading(true);
    try {
      const response = await findWarehouseDocumentById(Number(id));
      setDocument(response.data);
    } catch (error: any) {
      const errorMessage =
        error.response.data.message ??
        error.response.data.error ??
        "Error al cargar el documento";
      errorToast(errorMessage);
      navigate(`/${ROUTE}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = () => {
    if (document) {
      navigate(`/${ROUTE}/actualizar/${document.id}`);
    }
  };

  const handleConfirm = async () => {
    if (!confirmId) return;
    try {
      await confirmWarehouseDocument(confirmId);
      successToast("Documento confirmado exitosamente");
      await loadDocument();
    } catch (error: any) {
      const errorMessage =
        error.response.data.message ??
        error.response.data.error ??
        "Error al confirmar el documento";
      errorToast(errorMessage);
    } finally {
      setConfirmId(null);
    }
  };

  const handleCancel = async () => {
    if (!cancelId) return;
    try {
      await cancelWarehouseDocument(cancelId);
      successToast("Documento cancelado exitosamente");
      await loadDocument();
    } catch (error: any) {
      const errorMessage =
        error.response.data.message ??
        error.response.data.error ??
        "Error al cancelar el documento";
      errorToast(errorMessage);
    } finally {
      setCancelId(null);
    }
  };

  if (isLoading) {
    return (
      <FormWrapper>
        <TitleFormComponent
          title={`Detalles del Documento`}
          icon={WAREHOUSE_DOCUMENT.ICON}
          mode="detail"
          backRoute={ROUTE}
        />
        <FormSkeleton />
      </FormWrapper>
    );
  }

  if (!document) {
    return (
      <FormWrapper>
        <TitleFormComponent
          title={`Detalles del Documento`}
          icon={WAREHOUSE_DOCUMENT.ICON}
          mode="detail"
          backRoute={ROUTE}
        />
        <div className="text-center py-8">
          <p className="text-muted-foreground">Documento no encontrado</p>
        </div>
      </FormWrapper>
    );
  }

  const isEntry = document.document_type.startsWith("ENTRADA_");
  const currencySymbol = matchCurrency(document.currency || "PEN");

  return (
    <FormWrapper>
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <TitleFormComponent
            title={`Detalles del Documento ${document.document_number}`}
            icon={WAREHOUSE_DOCUMENT.ICON}
            mode="detail"
            backRoute={ROUTE}
          />
          <div className="flex gap-2">
            {document.status === "BORRADOR" && (
              <>
                <Button onClick={handleEdit} variant="outline">
                  <Pencil className="h-4 w-4 mr-2" />
                  Editar
                </Button>
                <Button
                  onClick={() => setConfirmId(document.id)}
                  variant="default"
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Confirmar
                </Button>
              </>
            )}
            {document.status === "CONFIRMADO" && (
              <Button
                onClick={() => setCancelId(document.id)}
                variant="destructive"
              >
                <XCircle className="h-4 w-4 mr-2" />
                Cancelar
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <GroupFormSection
          title="Información General"
          icon={FileText}
          cols={{
            sm: 1,
            md: 2,
            lg: 3,
          }}
        >
          <div>
            <span className="text-sm text-muted-foreground">
              Número de Documento
            </span>
            <p className="font-semibold text-lg font-mono">
              {document.document_number}
            </p>
          </div>
          <div>
            <span className="text-sm text-muted-foreground">Almacén</span>
            <p className="font-semibold">{document.warehouse_name}</p>
          </div>
          {document.destination_warehouse_name && (
            <div>
              <span className="text-sm text-muted-foreground">Almacén Destino</span>
              <p className="font-semibold">{document.destination_warehouse_name}</p>
            </div>
          )}
          <div>
            <span className="text-sm text-muted-foreground">
              Tipo de Documento
            </span>
            <div className="mt-1">
              <Badge variant={isEntry ? "default" : "secondary"}>
                {getDocumentTypeLabel(document.document_type)}
              </Badge>
            </div>
          </div>
          <div>
            <span className="text-sm text-muted-foreground">Responsable</span>
            <p className="font-semibold">{document.person_fullname}</p>
          </div>
          <div>
            <span className="text-sm text-muted-foreground">
              Fecha del Documento
            </span>
            <p className="font-semibold">
              {parseLocalDate(document.document_date).toLocaleDateString("es-ES", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
              })}
            </p>
          </div>
          <div>
            <span className="text-sm text-muted-foreground">Estado</span>
            <div className="mt-1">
              <Badge
                variant={getDocumentStatusVariant(document.status)}
                className="font-semibold"
              >
                {document.status}
              </Badge>
            </div>
          </div>
          <div>
            <span className="text-sm text-muted-foreground">Moneda</span>
            <p className="font-semibold">{document.currency || "PEN"}</p>
          </div>
          <div>
            <span className="text-sm text-muted-foreground">
              Fecha de Creación
            </span>
            <p className="font-semibold">
              {new Date(document.created_at).toLocaleDateString("es-ES", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          </div>

          {document.observations && (
            <div className="mt-6">
              <span className="text-sm text-muted-foreground">
                Observaciones
              </span>
              <p className="mt-1 text-sm bg-muted p-3 rounded-md">
                {document.observations}
              </p>
            </div>
          )}
        </GroupFormSection>

        <GroupFormSection
          title={`Detalles del Documento (${document.details?.length || 0} productos)`}
          icon={FileText}
          cols={{
            sm: 1,
          }}
        >
          {document.details && document.details.length > 0 ? (
            <div className="rounded-md border-none">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[50px]">#</TableHead>
                    <TableHead>Producto</TableHead>
                    <TableHead className="text-right">Cantidad</TableHead>
                    <TableHead className="text-right">Costo Unitario</TableHead>
                    <TableHead className="text-right">Subtotal</TableHead>
                    <TableHead>Observaciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {document.details.map((detail, index) => (
                    <TableRow key={detail.id || index}>
                      <TableCell className="font-medium">{index + 1}</TableCell>
                      <TableCell>{detail.product_name}</TableCell>
                      <TableCell className="text-right">
                        {detail.quantity}
                      </TableCell>
                      <TableCell className="text-right">
                        {currencySymbol} {Number(detail.unit_cost).toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {currencySymbol} {(detail.quantity * detail.unit_cost).toFixed(2)}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {detail.observations || "-"}
                      </TableCell>
                    </TableRow>
                  ))}
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="text-right font-bold text-lg"
                    >
                      Total:
                    </TableCell>
                    <TableCell className="text-right font-bold text-lg text-primary">
                      {currencySymbol}{" "}
                      {document.details
                        .reduce(
                          (sum, detail) =>
                            sum + detail.quantity * detail.unit_cost,
                          0,
                        )
                        .toFixed(2)}
                    </TableCell>
                    <TableCell></TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Badge variant="outline" className="text-lg p-3">
                No hay productos en este documento
              </Badge>
            </div>
          )}
        </GroupFormSection>
      </div>

      {confirmId !== null && (
        <AlertDialog
          open={true}
          onOpenChange={(open) => !open && setConfirmId(null)}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirmar Documento</AlertDialogTitle>
              <AlertDialogDescription>
                ¿Está seguro que desea confirmar este documento? Esta acción
                actualizará el inventario y no se podrá editar posteriormente.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={handleConfirm}>
                Confirmar
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      {cancelId !== null && (
        <AlertDialog
          open={true}
          onOpenChange={(open) => !open && setCancelId(null)}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Cancelar Documento</AlertDialogTitle>
              <AlertDialogDescription>
                ¿Está seguro que desea cancelar este documento? Esta acción
                revertirá los cambios en el inventario.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>No, mantener</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleCancel}
                className="bg-destructive"
              >
                Sí, cancelar
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </FormWrapper>
  );
}
