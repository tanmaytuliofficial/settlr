import { ShieldCheck, Smartphone } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export function SettingsPage() {
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-[#939CA6]">
          Application preferences, currency, and PWA status.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Currency &amp; Precision</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-between text-sm">
          <div>
            <div className="font-medium">Indian Rupee (INR ₹)</div>
            <div className="text-xs text-[#939CA6]">
              All ledger calculations use exact integer paise.
            </div>
          </div>
          <Badge variant="lime">INR</Badge>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Smartphone className="h-4 w-4 text-[#C8FF29]" />
            Progressive Web App
          </CardTitle>
        </CardHeader>
        <CardContent className="text-xs text-[#939CA6] space-y-2">
          <p>
            SETTLR is installable on Android, Chrome, and Edge. The service
            worker caches the app shell for fast startup.
          </p>
          <p>
            Financial writes require an active network connection to prevent
            offline split conflicts.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#34D399]" />
            Security
          </CardTitle>
        </CardHeader>
        <CardContent className="text-xs text-[#939CA6]">
          Protected by Supabase Auth and PostgreSQL Row Level Security (RLS).
          You only have access to groups you belong to.
        </CardContent>
      </Card>
    </div>
  );
}
