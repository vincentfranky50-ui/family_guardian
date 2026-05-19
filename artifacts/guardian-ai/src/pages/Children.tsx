import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListChildren, getListChildrenQueryKey,
  useCreateChild,
  useDeleteChild,
  useListDevices,
} from "@workspace/api-client-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Users, Plus, Trash2, Watch, Battery, Wifi, WifiOff, AlertCircle } from "lucide-react";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";

const avatarColors = ["#EC4899", "#3B82F6", "#8B5CF6", "#10B981", "#F59E0B", "#EF4444", "#06B6D4", "#84CC16"];

const schema = z.object({
  name: z.string().min(1, "Le nom est requis"),
  age: z.coerce.number().min(0, "Age invalide").max(18, "Age invalide"),
  avatarColor: z.string().default("#3B82F6"),
  notes: z.string().optional(),
});

export default function Children() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  const { data: children, isLoading } = useListChildren();
  const { data: devices } = useListDevices();
  const createChild = useCreateChild({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListChildrenQueryKey() });
        setOpen(false);
        toast({ title: "Profil créé", description: "L'enfant a été ajouté avec succès." });
      },
      onError: () => toast({ title: "Erreur", description: "Impossible de créer le profil.", variant: "destructive" }),
    },
  });
  const deleteChild = useDeleteChild({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListChildrenQueryKey() });
        toast({ title: "Profil supprimé" });
      },
    },
  });

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", age: 0, avatarColor: "#3B82F6", notes: "" },
  });

  function onSubmit(values: z.infer<typeof schema>) {
    createChild.mutate({ data: values });
  }

  function getDeviceForChild(childId: number) {
    return devices?.find((d) => d.childId === childId);
  }

  return (
    <div className="p-6 space-y-5 fade-in-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Profils enfants</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Gérez les profils et les bracelets associés</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <button className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors shadow-sm shadow-primary/20" data-testid="button-add-child">
              <Plus className="w-4 h-4" />
              Ajouter un enfant
            </button>
          </DialogTrigger>
          <DialogContent className="bg-card border-card-border">
            <DialogHeader>
              <DialogTitle>Nouveau profil enfant</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nom de l'enfant</FormLabel>
                    <FormControl><Input placeholder="ex: Emma" {...field} data-testid="input-child-name" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="age" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Age</FormLabel>
                    <FormControl><Input type="number" min={0} max={18} {...field} data-testid="input-child-age" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="notes" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes (allergies, informations médicales)</FormLabel>
                    <FormControl><Input placeholder="ex: Allergique aux arachides" {...field} data-testid="input-child-notes" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="avatarColor" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Couleur du profil</FormLabel>
                    <div className="flex gap-2 flex-wrap">
                      {avatarColors.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => field.onChange(c)}
                          className={`w-8 h-8 rounded-full transition-all ${field.value === c ? "ring-2 ring-white ring-offset-2 ring-offset-card scale-110" : "hover:scale-105"}`}
                          style={{ background: c }}
                          data-testid={`button-color-${c}`}
                        />
                      ))}
                    </div>
                    <FormMessage />
                  </FormItem>
                )} />
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 bg-muted text-foreground rounded-lg text-sm hover:bg-accent transition-colors" data-testid="button-cancel-child">
                    Annuler
                  </button>
                  <button type="submit" disabled={createChild.isPending} className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50" data-testid="button-submit-child">
                    {createChild.isPending ? "Création..." : "Créer le profil"}
                  </button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-48 bg-card border border-card-border rounded-xl animate-pulse" />
          ))}
        </div>
      ) : children?.length === 0 ? (
        <div className="text-center py-20 bg-card border border-card-border rounded-xl">
          <Users className="w-14 h-14 mx-auto mb-4 text-muted-foreground/30" />
          <h3 className="text-lg font-semibold text-foreground mb-2">Aucun enfant enregistré</h3>
          <p className="text-sm text-muted-foreground">Ajoutez le profil de votre premier enfant pour commencer la surveillance</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {children?.map((child) => {
            const device = getDeviceForChild(child.id);
            return (
              <div key={child.id} className="bg-card border border-card-border rounded-xl p-5 hover:border-primary/30 transition-colors" data-testid={`card-child-${child.id}`}>
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-xl font-bold text-white shadow-lg" style={{ background: child.avatarColor }}>
                      {child.name[0]}
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground">{child.name}</h3>
                      <p className="text-xs text-muted-foreground">{child.age} ans</p>
                    </div>
                  </div>
                  <button
                    onClick={() => deleteChild.mutate({ id: child.id })}
                    className="w-7 h-7 rounded-lg bg-red-400/10 text-red-400 flex items-center justify-center hover:bg-red-400/20 transition-colors"
                    data-testid={`button-delete-child-${child.id}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {child.notes && (
                  <div className="flex items-start gap-2 p-2 bg-yellow-400/10 border border-yellow-400/20 rounded-lg mb-3 text-xs">
                    <AlertCircle className="w-3.5 h-3.5 text-yellow-400 flex-shrink-0 mt-0.5" />
                    <span className="text-yellow-400">{child.notes}</span>
                  </div>
                )}

                <div className="border-t border-border/40 pt-3 mt-3">
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-2">
                    <Watch className="w-3.5 h-3.5" />
                    <span className="font-medium">Bracelet IoT</span>
                  </div>
                  {device ? (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] text-muted-foreground font-mono">{device.serialNumber}</span>
                        <div className="flex items-center gap-1.5">
                          {device.isOnline ? (
                            <div className="flex items-center gap-1 text-emerald-400 text-[10px]">
                              <Wifi className="w-3 h-3" />
                              En ligne
                            </div>
                          ) : (
                            <div className="flex items-center gap-1 text-muted-foreground text-[10px]">
                              <WifiOff className="w-3 h-3" />
                              Hors ligne
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Battery className={`w-3.5 h-3.5 ${device.batteryLevel < 20 ? "text-red-400" : device.batteryLevel < 40 ? "text-orange-400" : "text-emerald-400"}`} />
                        <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${device.batteryLevel < 20 ? "bg-red-400" : device.batteryLevel < 40 ? "bg-orange-400" : "bg-emerald-400"}`}
                            style={{ width: `${device.batteryLevel}%` }}
                          />
                        </div>
                        <span className="text-[10px] text-muted-foreground">{device.batteryLevel}%</span>
                      </div>
                      <div className="flex gap-3 text-[10px] text-muted-foreground">
                        {device.heartRate && <span>Pouls: {device.heartRate} bpm</span>}
                        {device.temperature && <span>Temp: {device.temperature.toFixed(1)}°C</span>}
                        <span className="ml-auto">{device.networkType}</span>
                      </div>
                      {device.lastHeartbeat && (
                        <div className="text-[10px] text-muted-foreground">
                          Dernière sync: {formatDistanceToNow(new Date(device.lastHeartbeat), { addSuffix: true, locale: fr })}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-[11px] text-muted-foreground p-2 bg-muted/30 rounded-lg text-center">
                      Aucun bracelet associé
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
