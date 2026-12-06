import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Download, KeyRound, RefreshCw, Search, ShieldCheck, Trash2 } from 'lucide-react';
import { exportBackupJson, daysSinceBackup } from '../db/backup';
import { deleteApiKey, isPlausibleApiKey, saveApiKey, useApiKeyMask } from '../db/secrets';
import { DEFAULT_MODEL, setSetting, useSetting, type TextSize } from '../db/settings';
import { loadTaco, searchFoods, type TacoData } from '../data/taco';
import { downloadText } from '../lib/download';
import { applyTextSize } from '../lib/textSize';
import { forceUpdate } from '../lib/forceUpdate';
import { useOnline } from '../lib/useOnline';
import { todayISO } from '../domain/dates';
import { fmt } from '../lib/format';
import { Badge, BottomSheet, Button, Card, CardTitle, Notice, PageHeader, Select, Switch, Tabs, TextInput, useSnackbar } from '../ui';
import { RestoreFlow } from '../components/RestoreFlow';
import { InstallCard } from '../components/InstallCard';
import { isNativeApp, liveActivityEnabled, setLiveActivityEnabled } from '../native/bridge';
import { CustomFoodsCard } from '../features/diary/CustomFoodsCard';
import { MealsEditor } from '../features/diary/MealsEditor';

const MODEL_PRESETS = [
  { value: 'claude-haiku-5-5', label: 'Haiku 5.5 · padrão (barato)' },
  { value: 'claude-sonnet-5-5', label: 'Sonnet 5.5' },
  { value: 'claude-opus-5-5', label: 'Opus 5.5 · mais caro' },
  { value: 'custom', label: 'Outro modelo…' },
];

export function Settings() {
  const navigate = useNavigate();
  return (
    <>
      <PageHeader title="Configurações" action={<Button variant="secondary" icon={ChevronLeft} aria-label="Voltar" onClick={() => navigate('/perfil')} />} />
      <InstallCard />
      <LiveActivityCard />
      <ApiKeyCard />
      <MealsEditor />
      <CustomFoodsCard />
      <ModelCard />
      <AppearanceCard />
      <BackupCard />
      <StorageCard />
      <FoodBaseCard />
      <UpdateCard />
      <Card>
        <p className="muted">Macros v{__APP_VERSION__} · Tudo fica neste aparelho. Sem contas, sem analytics, sem scripts de terceiros.</p>
      </Card>
    </>
  );
}

/** Só no app de iPhone: liga a Live Activity da próxima refeição na tela bloqueada. */
function LiveActivityCard() {
  const [on, setOn] = useState(liveActivityEnabled);
  if (!isNativeApp()) return null;
  return (
    <Card>
      <div className="row row--spread">
        <CardTitle hint="Mostra na tela bloqueada e na Dynamic Island quanto falta para a próxima refeição e o que resta de kcal e proteína.">Próxima refeição na tela bloqueada</CardTitle>
        <Switch
          checked={on}
          label="Próxima refeição na tela bloqueada"
          onChange={(v) => {
            setOn(v);
            setLiveActivityEnabled(v);
          }}
        />
      </div>
    </Card>
  );
}

function UpdateCard() {
  const online = useOnline();
  const [busy, setBusy] = useState(false);
  return (
    <Card>
      <div className="stack">
        <CardTitle hint="Se o app parecer na versão antiga, isto apaga o cache do app e baixa tudo de novo. Seu plano, diário, chat e chave não são apagados.">Atualização do app</CardTitle>
        <p className="muted num">Versão instalada: v{__APP_VERSION__}</p>
        {!online && <Notice tone="warn">Sem internet: conecte-se para atualizar.</Notice>}
        <Button
          icon={RefreshCw}
          block
          disabled={busy || !online}
          onClick={() => {
            setBusy(true);
            void forceUpdate();
          }}
        >
          {busy ? 'Atualizando…' : 'Forçar atualização'}
        </Button>
      </div>
    </Card>
  );
}

function ApiKeyCard() {
  const { loading, mask } = useApiKeyMask();
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const snack = useSnackbar();

  async function save() {
    if (!isPlausibleApiKey(value)) {
      setError('Isso não parece uma chave da Anthropic (começa com sk-ant-).');
      return;
    }
    await saveApiKey(value);
    setValue('');
    setError(null);
    snack.show({ message: 'Chave salva neste aparelho.' });
  }

  return (
    <Card>
      <div className="stack">
        <CardTitle hint="Usada só pelo chat com a IA. O resto do app funciona sem ela.">Chave da IA (Anthropic)</CardTitle>
        <Notice tone="warn">Use uma chave dedicada a este app, com limite de gasto baixo no Console da Anthropic.</Notice>
        {!loading && mask ? (
          <div className="stack">
            <div className="row">
              <KeyRound size={24} strokeWidth={1.75} aria-hidden="true" />
              <p className="strong num grow">{mask}</p>
              <Badge tone="accent">salva</Badge>
            </div>
            <Button variant="danger" icon={Trash2} block onClick={() => setConfirmDelete(true)}>
              Apagar chave
            </Button>
          </div>
        ) : (
          <div className="stack">
            <TextInput
              label="Cole sua chave"
              type="password"
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              name="anthropic-key"
              placeholder="sk-ant-…"
              value={value}
              onChange={setValue}
              error={error}
              hint="Fica só neste aparelho e nunca entra no backup."
            />
            <Button variant="primary" block disabled={!value} onClick={() => void save()}>
              Salvar chave
            </Button>
          </div>
        )}
      </div>
      <BottomSheet
        open={confirmDelete}
        auto
        title="Apagar a chave?"
        onClose={() => setConfirmDelete(false)}
        footer={
          <>
            <Button onClick={() => setConfirmDelete(false)}>Cancelar</Button>
            <Button
              variant="primary"
              onClick={async () => {
                await deleteApiKey();
                setConfirmDelete(false);
                snack.show({ message: 'Chave apagada.' });
              }}
            >
              Apagar
            </Button>
          </>
        }
      >
        <p>O chat com a IA para de funcionar até você colar uma chave de novo. Seus dados não são afetados.</p>
      </BottomSheet>
    </Card>
  );
}

function ModelCard() {
  const model = useSetting('model');
  const isPreset = MODEL_PRESETS.some((m) => m.value === model && m.value !== 'custom');
  const [custom, setCustom] = useState('');
  const [forceCustom, setForceCustom] = useState(false);
  const showCustom = forceCustom || !isPreset;

  useEffect(() => {
    if (!isPreset) setCustom(model);
  }, [isPreset, model]);

  return (
    <Card>
      <div className="stack">
        <CardTitle hint="Padrão no mais barato que dá conta do recado.">Modelo da IA</CardTitle>
        <Select
          label="Modelo"
          value={showCustom ? 'custom' : model}
          options={MODEL_PRESETS}
          onChange={(v) => {
            if (v === 'custom') setForceCustom(true);
            else {
              setForceCustom(false);
              void setSetting('model', v);
            }
          }}
        />
        {showCustom && (
          <TextInput
            label="ID do modelo"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={custom}
            onChange={setCustom}
            onBlur={() => void setSetting('model', custom.trim() || DEFAULT_MODEL)}
            hint="Ex.: claude-sonnet-5-5"
          />
        )}
      </div>
    </Card>
  );
}

function AppearanceCard() {
  const size = useSetting('textSize');
  return (
    <Card>
      <div className="stack">
        <CardTitle hint="Como o zoom do sistema fica bloqueado, ajuste o texto aqui.">Tamanho do texto</CardTitle>
        <Tabs<TextSize>
          ariaLabel="Tamanho do texto"
          value={size}
          options={[
            { value: 'small', label: 'Pequeno' },
            { value: 'normal', label: 'Normal' },
            { value: 'large', label: 'Grande' },
          ]}
          onChange={(v) => {
            applyTextSize(v);
            void setSetting('textSize', v);
          }}
        />
      </div>
    </Card>
  );
}

function BackupCard() {
  const last = useSetting('lastBackupAt');
  const snack = useSnackbar();
  const days = daysSinceBackup(last);

  async function doExport() {
    const json = await exportBackupJson();
    downloadText(`macros-backup-${todayISO()}.json`, json);
    snack.show({ message: 'Backup exportado.' });
  }

  return (
    <Card>
      <div className="stack">
        <CardTitle hint="Tudo mora só neste aparelho. Exporte de vez em quando.">Backup</CardTitle>
        <p className="muted">
          {days == null ? 'Você ainda não exportou um backup.' : days === 0 ? 'Último backup: hoje.' : `Último backup: há ${days} dia(s).`}
        </p>
        <Button variant="primary" icon={Download} block onClick={() => void doExport()}>
          Exportar backup (JSON)
        </Button>
        <RestoreFlow />
        <p className="muted">A chave da IA não entra no arquivo. Guarde o backup em um lugar seguro: ele tem seus dados de saúde.</p>
      </div>
    </Card>
  );
}

function StorageCard() {
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [usage, setUsage] = useState<string | null>(null);

  async function refresh() {
    try {
      setPersisted((await navigator.storage?.persisted?.()) ?? null);
      const est = await navigator.storage?.estimate?.();
      if (est?.usage != null) setUsage(`${fmt(est.usage / 1024, 0)} KB usados`);
    } catch {
      setPersisted(null);
    }
  }
  useEffect(() => {
    void refresh();
  }, []);

  return (
    <Card>
      <div className="stack">
        <div className="row row--spread">
          <CardTitle hint="Reduz o risco de o navegador apagar seus dados.">Proteção do armazenamento</CardTitle>
          {persisted != null && <Badge tone={persisted ? 'accent' : 'warn'}>{persisted ? 'protegido' : 'não garantido'}</Badge>}
        </div>
        {usage && <p className="muted num">{usage}</p>}
        {persisted === false && (
          <>
            <Notice tone="warn">No iPhone, instale o app na tela inicial para o sistema tratar os dados como permanentes. E faça backup.</Notice>
            <Button
              icon={ShieldCheck}
              block
              onClick={async () => {
                await navigator.storage?.persist?.();
                await refresh();
              }}
            >
              Pedir proteção
            </Button>
          </>
        )}
      </div>
    </Card>
  );
}

function FoodBaseCard() {
  const [taco, setTaco] = useState<TacoData | null>(null);
  const [q, setQ] = useState('');
  useEffect(() => {
    void loadTaco().then(setTaco);
  }, []);
  const results = taco && q.trim().length >= 2 ? searchFoods(taco.foods, q, 6) : [];

  return (
    <Card>
      <div className="stack">
        <CardTitle hint={taco ? `${taco.source} · ${taco.count} alimentos, por 100 g` : 'Carregando…'}>Base de alimentos (TACO)</CardTitle>
        <TextInput label="Testar a busca" placeholder="ex.: arroz, feijão, frango" value={q} onChange={setQ} />
        {results.map((f) => (
          <div className="list-item" key={f.id}>
            <Search size={24} strokeWidth={1.75} aria-hidden="true" />
            <div className="grow">
              <p className="strong">{f.n}</p>
              <p className="muted num">
                {f.k == null ? 'sem dado' : `${fmt(f.k)} kcal`} · P {f.p == null ? '—' : fmt(f.p, 1)} · C {f.c == null ? '—' : fmt(f.c, 1)} · G {f.f == null ? '—' : fmt(f.f, 1)}
              </p>
            </div>
          </div>
        ))}
        {q.trim().length >= 2 && taco && results.length === 0 && <p className="muted">Nada encontrado. Você poderá cadastrar o alimento pelo rótulo.</p>}
      </div>
    </Card>
  );
}
