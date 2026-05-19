import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListContacts, getListContactsQueryKey,
  useCreateContact,
  useDeleteContact,
} from "@workspace/api-client-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Phone, Plus, Trash2, Star, Shield } from "lucide-react";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";

const schema = z.object({
  name: z.string().min(1, "Le nom est requis"),
  phone: z.string().min(1, "Le téléphone est requis"),
  relationship: z.string().min(1, "La relation est requise"),
  email: z.string().email("Email invalide").optional().or(z.literal("")),
  isPrimary: z.boolean().default(false),
});

const relationshipOptions = ["Mère", "Père", "Grand-mère", "Grand-père", "Tuteur", "Médecin", "Urgences", "Autre"];

export default function Contacts() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const { data: contacts, isLoading } = useListContacts();
  const createContact = useCreateContact({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListContactsQueryKey() });
        setOpen(false);
        toast({ title: "Contact ajouté avec succès" });
        form.reset();
      },
      onError: () => toast({ title: "Erreur", description: "Impossible d'ajouter le contact.", variant: "destructive" }),
    },
  });
  const deleteContact = useDeleteContact({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListContactsQueryKey() });
        toast({ title: "Contact supprimé" });
      },
    },
  });

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", phone: "", relationship: "", email: "", isPrimary: false },
  });

  function onSubmit(values: z.infer<typeof schema>) {
    createContact.mutate({ data: { ...values, email: values.email || undefined } });
  }

  const primary = contacts?.filter((c) => c.isPrimary) ?? [];
  const secondary = contacts?.filter((c) => !c.isPrimary) ?? [];

  return (
    <div className="p-6 space-y-5 fade-in-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Contacts d'urgence</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Personnes à contacter en cas d'alerte SOS</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <button className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors shadow-sm shadow-primary/20" data-testid="button-add-contact">
              <Plus className="w-4 h-4" />
              Ajouter un contact
            </button>
          </DialogTrigger>
          <DialogContent className="bg-card border-card-border">
            <DialogHeader>
              <DialogTitle>Nouveau contact d'urgence</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nom complet</FormLabel>
                    <FormControl><Input placeholder="ex: Marie Martin" {...field} data-testid="input-contact-name" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="phone" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Téléphone</FormLabel>
                    <FormControl><Input placeholder="ex: +33 6 12 34 56 78" {...field} data-testid="input-contact-phone" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="relationship" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Relation</FormLabel>
                    <FormControl>
                      <select {...field} className="w-full px-3 py-2 bg-background border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ring" data-testid="select-contact-relationship">
                        <option value="">Choisir...</option>
                        {relationshipOptions.map((r) => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="email" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email (optionnel)</FormLabel>
                    <FormControl><Input type="email" placeholder="email@exemple.fr" {...field} data-testid="input-contact-email" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="isPrimary" render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        id="isPrimary"
                        checked={field.value}
                        onChange={(e) => field.onChange(e.target.checked)}
                        className="w-4 h-4 rounded"
                        data-testid="checkbox-contact-primary"
                      />
                      <FormLabel htmlFor="isPrimary" className="cursor-pointer">Contact principal (prioritaire pour les alertes SOS)</FormLabel>
                    </div>
                  </FormItem>
                )} />
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 bg-muted rounded-lg text-sm hover:bg-accent transition-colors" data-testid="button-cancel-contact">Annuler</button>
                  <button type="submit" disabled={createContact.isPending} className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50" data-testid="button-submit-contact">
                    {createContact.isPending ? "Ajout..." : "Ajouter"}
                  </button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-20 bg-card border border-card-border rounded-xl animate-pulse" />)}</div>
      ) : contacts?.length === 0 ? (
        <div className="text-center py-20 bg-card border border-card-border rounded-xl">
          <Phone className="w-14 h-14 mx-auto mb-4 text-muted-foreground/30" />
          <h3 className="text-lg font-semibold text-foreground mb-2">Aucun contact d'urgence</h3>
          <p className="text-sm text-muted-foreground">Ajoutez des contacts qui seront alertés en cas d'urgence</p>
        </div>
      ) : (
        <div className="space-y-4">
          {primary.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                <Star className="w-3.5 h-3.5 text-yellow-400" />
                Contact principal
              </div>
              {primary.map((c) => (
                <ContactCard key={c.id} contact={c} onDelete={(id) => deleteContact.mutate({ id })} />
              ))}
            </div>
          )}
          {secondary.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                <Shield className="w-3.5 h-3.5" />
                Contacts secondaires
              </div>
              {secondary.map((c) => (
                <ContactCard key={c.id} contact={c} onDelete={(id) => deleteContact.mutate({ id })} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface Contact {
  id: number;
  name: string;
  phone: string;
  relationship: string;
  isPrimary: boolean;
  email?: string | null;
}

function ContactCard({ contact, onDelete }: { contact: Contact; onDelete: (id: number) => void }) {
  return (
    <div className={`flex items-center gap-4 p-4 bg-card border rounded-xl mb-2 ${contact.isPrimary ? "border-yellow-400/30 shadow-sm shadow-yellow-400/10" : "border-card-border"}`} data-testid={`card-contact-${contact.id}`}>
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${contact.isPrimary ? "bg-yellow-400/10" : "bg-primary/10"}`}>
        <Phone className={`w-5 h-5 ${contact.isPrimary ? "text-yellow-400" : "text-primary"}`} />
      </div>
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-foreground">{contact.name}</span>
          {contact.isPrimary && <Star className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />}
          <span className="text-xs text-muted-foreground bg-muted/50 px-2 py-0.5 rounded-full">{contact.relationship}</span>
        </div>
        <div className="flex gap-4 mt-0.5 text-xs text-muted-foreground">
          <a href={`tel:${contact.phone}`} className="hover:text-primary transition-colors">{contact.phone}</a>
          {contact.email && <a href={`mailto:${contact.email}`} className="hover:text-primary transition-colors">{contact.email}</a>}
        </div>
      </div>
      <button onClick={() => onDelete(contact.id)} className="w-8 h-8 rounded-lg bg-red-400/10 text-red-400 flex items-center justify-center hover:bg-red-400/20 transition-colors flex-shrink-0" data-testid={`button-delete-contact-${contact.id}`}>
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
