import { Shield, Lock, Eye, Database, FileText, Bell, ChevronRight, CheckCircle2 } from "lucide-react";

const settingsSections = [
  {
    title: "Sécurité des données",
    icon: Lock,
    color: "text-blue-400",
    bg: "bg-blue-400/10",
    items: [
      { label: "Chiffrement AES-256", value: "Activé", status: "ok" },
      { label: "Authentification JWT", value: "Activé", status: "ok" },
      { label: "OAuth2", value: "Configuré", status: "ok" },
      { label: "Protection anti-spoofing GPS", value: "Active", status: "ok" },
      { label: "Détection clonage bracelet", value: "Active", status: "ok" },
    ],
  },
  {
    title: "Conformité RGPD",
    icon: Eye,
    color: "text-purple-400",
    bg: "bg-purple-400/10",
    items: [
      { label: "Consentement parental", value: "Accordé", status: "ok" },
      { label: "Droit à l'effacement", value: "Disponible", status: "ok" },
      { label: "Minimisation des données", value: "Activée", status: "ok" },
      { label: "Délégué à la protection (DPO)", value: "À configurer", status: "warn" },
      { label: "Registre des traitements", value: "En cours", status: "warn" },
    ],
  },
  {
    title: "Stockage et rétention",
    icon: Database,
    color: "text-emerald-400",
    bg: "bg-emerald-400/10",
    items: [
      { label: "Rétention données GPS", value: "90 jours", status: "ok" },
      { label: "Rétention historique alertes", value: "365 jours", status: "ok" },
      { label: "Anonymisation données IA", value: "Activée", status: "ok" },
      { label: "Chiffrement au repos", value: "Activé", status: "ok" },
      { label: "Sauvegarde automatique", value: "Toutes les 6h", status: "ok" },
    ],
  },
  {
    title: "Notifications",
    icon: Bell,
    color: "text-yellow-400",
    bg: "bg-yellow-400/10",
    items: [
      { label: "Alertes SOS", value: "Push + SMS", status: "ok" },
      { label: "Géofencing", value: "Push", status: "ok" },
      { label: "Batterie faible", value: "Push", status: "ok" },
      { label: "Anti-spam alertes", value: "Activé (seuil 5 min)", status: "ok" },
      { label: "Mode silencieux la nuit", value: "22h - 7h", status: "ok" },
    ],
  },
];

const auditLog = [
  { action: "Connexion administrateur", user: "Compte principal", time: "Il y a 2 minutes", type: "auth" },
  { action: "Alerte résolue #3", user: "Compte principal", time: "Il y a 45 minutes", type: "alert" },
  { action: "Profil enfant créé: Sophie", user: "Compte principal", time: "Il y a 3 heures", type: "data" },
  { action: "Bracelet associé: GRD-3-001", user: "Système", time: "Il y a 3 heures", type: "device" },
  { action: "Exportation données refusée", user: "Tentative inconnue", time: "Il y a 1 jour", type: "security" },
];

export default function Settings() {
  return (
    <div className="p-6 space-y-6 fade-in-up">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Paramètres & Conformité</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Sécurité, RGPD et gestion de la plateforme</p>
      </div>

      {/* Security level banner */}
      <div className="flex items-center gap-4 p-5 bg-emerald-400/5 border border-emerald-400/20 rounded-xl">
        <div className="w-12 h-12 rounded-2xl bg-emerald-400/10 flex items-center justify-center flex-shrink-0">
          <Shield className="w-6 h-6 text-emerald-400" />
        </div>
        <div>
          <div className="text-sm font-bold text-foreground">Niveau de sécurité: Élevé</div>
          <div className="text-xs text-muted-foreground mt-0.5">Chiffrement bout-en-bout actif • Conformité RGPD partielle • Audit log activé</div>
        </div>
        <div className="ml-auto text-right">
          <div className="text-2xl font-bold text-emerald-400">87%</div>
          <div className="text-xs text-muted-foreground">Score sécurité</div>
        </div>
      </div>

      {/* Settings sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {settingsSections.map((section) => (
          <div key={section.title} className="bg-card border border-card-border rounded-xl p-5">
            <div className="flex items-center gap-3 mb-4">
              <div className={`w-8 h-8 rounded-lg ${section.bg} flex items-center justify-center`}>
                <section.icon className={`w-4 h-4 ${section.color}`} />
              </div>
              <h2 className="font-semibold text-foreground text-sm">{section.title}</h2>
            </div>
            <div className="space-y-2.5">
              {section.items.map((item) => (
                <div key={item.label} className="flex items-center justify-between" data-testid={`setting-${item.label}`}>
                  <span className="text-xs text-muted-foreground">{item.label}</span>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className={`w-3 h-3 ${item.status === "ok" ? "text-emerald-400" : "text-yellow-400"}`} />
                    <span className={`text-xs font-medium ${item.status === "ok" ? "text-foreground" : "text-yellow-400"}`}>{item.value}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* GDPR Rights */}
      <div className="bg-card border border-card-border rounded-xl p-5">
        <div className="flex items-center gap-3 mb-4">
          <FileText className="w-4 h-4 text-primary" />
          <h2 className="font-semibold text-foreground text-sm">Droits RGPD — Actions disponibles</h2>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: "Exporter mes données", desc: "Format JSON/CSV chiffré" },
            { label: "Effacer mes données", desc: "Suppression irréversible" },
            { label: "Gestion des consentements", desc: "Modifier les autorisations" },
            { label: "Rapport d'accès", desc: "Qui a accédé à mes données" },
          ].map((action) => (
            <button key={action.label} className="flex items-center justify-between p-3 bg-muted/30 border border-border/40 rounded-lg hover:bg-accent transition-colors text-left" data-testid={`button-gdpr-${action.label}`}>
              <div>
                <div className="text-xs font-medium text-foreground">{action.label}</div>
                <div className="text-[10px] text-muted-foreground mt-0.5">{action.desc}</div>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0 ml-2" />
            </button>
          ))}
        </div>
      </div>

      {/* Audit log */}
      <div className="bg-card border border-card-border rounded-xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <FileText className="w-4 h-4 text-primary" />
          <h2 className="font-semibold text-foreground text-sm">Journal d'audit</h2>
          <span className="ml-auto text-xs text-muted-foreground">Dernières 24h</span>
        </div>
        <div className="space-y-2">
          {auditLog.map((entry, i) => (
            <div key={i} className="flex items-center gap-3 py-2 border-b border-border/30 last:border-0" data-testid={`row-audit-${i}`}>
              <div className={`w-2 h-2 rounded-full flex-shrink-0 ${entry.type === "security" ? "bg-red-400" : entry.type === "auth" ? "bg-blue-400" : entry.type === "alert" ? "bg-orange-400" : "bg-emerald-400"}`} />
              <div className="flex-1 min-w-0">
                <div className="text-xs font-medium text-foreground">{entry.action}</div>
                <div className="text-[10px] text-muted-foreground">{entry.user}</div>
              </div>
              <span className="text-[10px] text-muted-foreground flex-shrink-0">{entry.time}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
