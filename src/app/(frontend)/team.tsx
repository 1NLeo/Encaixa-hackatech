'use client'

import { useEffect, useRef, useState } from 'react'
import {
  cost,
  days,
  longDays,
  money,
  moneyShort,
  labelList,
  type Person,
  type Workspace,
} from '@/lib/jornada'
import {
  Avatar,
  Empty,
  Field,
  Icon,
  Input,
  SectionTitle,
  Select,
  Title,
  iconButton,
  panel,
  primary,
  secondary,
  tag,
} from './ui'
import { Modal, SaveForm, useWorkspace } from './workspace'
import { PhoneField, contatosDaEquipe } from './phone-field'
import { validPhone } from '@/lib/whatsapp'

function WhatsappInput({ unit, person }: { unit: Workspace; person?: Person }) {
  const [numero, setNumero] = useState(person?.whatsapp ?? '')
  const outros = contatosDaEquipe(unit.people.filter((p) => p.key !== person?.key))
  const dono = numero.length >= 10 ? outros.find((c) => c.numero === numero) : undefined
  return (
    <PhoneField
      label="WhatsApp (com DDD)"
      name="whatsapp"
      value={numero}
      onChange={setNumero}
      contatos={outros}
      help={
        dono
          ? `Atenção: este número já está no cadastro de ${dono.nome}.`
          : "Opcional. Usado só para avisar mudanças na escala."
      }
      error={
        numero && numero.length >= 10 && !validPhone(numero)
          ? 'Número inválido: use DDD + 9 + 8 dígitos, por exemplo (61) 99999-9999.'
          : undefined
      }
    />
  )
}

const recordNames = {
  preference: 'Prefere',
  unavailable: 'Não pode',
  agreed: 'Ajuste acordado',
}
const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

export function Team() {
  const { state, ready } = useWorkspace()
  const [query, setQuery] = useState('')
  const [role, setRole] = useState('')
  const [edit, setEdit] = useState<Person | 'new' | null>(null)
  const [remove, setRemove] = useState<Person | null>(null)
  const [records, setRecords] = useState<string | null>(null)
  const abriuDoLink = useRef(false)
  useEffect(() => {
    if (abriuDoLink.current || !state) return
    const chave = new URLSearchParams(window.location.search).get('editar')
    const alvo = chave ? state.people.find((pessoa) => pessoa.key === chave) : undefined
    if (alvo) {
      abriuDoLink.current = true
      setEdit(alvo)
    }
  }, [state])
  const p = state?.people.find((p) => p.key === records)
  const people = state?.people ?? []
  const list = people.filter(
    (p) =>
      normalize(`${p.name} ${p.role}`).includes(normalize(query)) && (!role || p.role === role),
  )
  const costs = people.map(cost)
  const teamCost = costs.some((c) => c === null)
    ? 'Pendente'
    : moneyShort(costs.reduce<number>((n, c) => n + Math.round((c ?? 0) * 100), 0) / 100)
  return (
    <>
      <Title
        title="Equipe"
        subtitle="Gerencie profissionais, jornadas e preferências em um só lugar."
      >
        <button
          type="button"
          className={primary}
          data-presentation-primary
          onClick={() => setEdit('new')}
          disabled={!state}
        >
          <Icon name="plus" size={17} /> Adicionar funcionário
        </button>
      </Title>
      <div className="mb-6 grid gap-4 sm:grid-cols-3 [&_h2]:text-[32px] [&_h2]:leading-none [&_p]:mt-2">
        <div className={`${panel} p-6`}>
          <SectionTitle
            icon="users"
            title={String(people.length).padStart(2, '0')}
            subtitle="Profissionais ativos"
          />
        </div>
        <div className={`${panel} p-6`}>
          <SectionTitle
            icon="clock"
            title={`${people.reduce((n, p) => n + p.hours, 0)}h`}
            subtitle="Jornada contratual semanal"
          />
        </div>
        <div className={`${panel} p-6`}>
          <SectionTitle
            icon="wallet"
            title={state ? teamCost : '—'}
            subtitle="Custo semanal estimado"
          />
        </div>
      </div>
      <section className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-4 sm:px-5">
          <SectionTitle
            title="Funcionários"
            subtitle={`${list.length} de ${people.length} profissionais`}
          />
          <div className="flex flex-wrap items-end gap-2">
            <Field label="Buscar por nome ou função">
              <span className="relative block">
                <Icon
                  name="search"
                  size={16}
                  className="pointer-events-none absolute top-3 left-2.5 text-muted"
                />
                <Input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar funcionário"
                  className="w-[195px]! pl-8! text-[13px]!"
                />
              </span>
            </Field>
            <Field label="Filtrar função">
              <Select
                aria-label="Filtrar função"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-auto! text-[13px]!"
              >
                <option value="">Todas as funções</option>
                {state?.roles.map((role) => (
                  <option key={role}>{role}</option>
                ))}
              </Select>
            </Field>
          </div>
        </div>
        {list.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[690px] text-left text-[13px]">
              <thead className="border-y border-line bg-[#f7f9fb] text-[10px] font-extrabold tracking-[0.08em] text-muted uppercase">
                <tr>
                  {[
                    'Funcionário',
                    'Função',
                    'Jornada',
                    'O que funciona para a pessoa',
                    'Custo semanal',
                    'Ações',
                  ].map((label, i) => (
                    <th
                      scope="col"
                      key={label}
                      className={`px-3 py-3 ${i === 0 ? 'pl-5' : ''} ${i === 5 ? 'text-center' : ''}`}
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {list.map((p) => {
                  const value = cost(p)
                  return (
                    <tr
                      key={p.key}
                      className="border-b border-line last:border-b-0 hover:bg-[#fafcfd]"
                    >
                      <th scope="row" className="px-3 py-3 pl-5">
                        <span className="flex items-center gap-2.5">
                          <Avatar name={p.name} color={p.color} />
                          <span className="font-extrabold">{p.name}</span>
                        </span>
                      </th>
                      <td className="px-3 py-3 text-muted">{labelList(p.skills)}</td>
                      <td className="px-3 py-3">
                        <span className={`${tag} bg-[#eaf4f3] text-teal`}>5×2 · {p.hours}h</span>
                        <span
                          className={`mt-1.5 flex items-center gap-1 text-xs font-bold ${p.whatsapp ? 'text-teal' : 'text-muted'}`}
                        >
                          <Icon name="whatsapp" size={14} />
                          {p.whatsapp ? 'Com WhatsApp' : 'Sem número'}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <button
                          type="button"
                          className="max-w-[245px] rounded text-left hover:underline"
                          onClick={() => setRecords(p.key)}
                          aria-label={`Editar restrições e preferências de ${p.name}`}
                        >
                          {p.windows.length || p.noticeDays ? (
                            <span className="flex flex-wrap gap-1">
                              {p.windows.slice(0, 2).map((w, i) => (
                                <span
                                  key={i}
                                  className={`${tag} ${w.kind === 'preference' ? 'bg-[#eef0f9] text-[#584e86]' : 'bg-[#fff2d7] text-ink'}`}
                                >
                                  <Icon
                                    size={13}
                                    name={
                                      w.kind === 'unavailable'
                                        ? 'lock'
                                        : w.kind === 'preference'
                                          ? 'star'
                                          : 'check'
                                    }
                                  />
                                  {w.label.startsWith(recordNames[w.kind])
                                    ? w.label
                                    : `${recordNames[w.kind]} · ${w.label}`}
                                  {p.key === 'rafa' &&
                                    w.label === 'Não pode antes das 10h no sábado' &&
                                    ' (bloqueia)'}
                                  {p.key === 'rafa' && w.label === 'Prefere tarde' && ' (orienta)'}
                                </span>
                              ))}
                              {p.windows.length > 2 && (
                                <span className={`${tag} bg-canvas text-muted`}>
                                  +{p.windows.length - 2}
                                </span>
                              )}
                              {p.noticeDays && (
                                <span className={`${tag} bg-[#e4f4ed] text-[#185744]`}>
                                  <Icon name="clock" size={13} /> Avisar com {p.noticeDays} dias
                                </span>
                              )}
                            </span>
                          ) : (
                            <span className="text-xs text-muted">Sem registro</span>
                          )}
                        </button>
                      </td>
                      <td className="px-3 py-3 font-extrabold">
                        {value === null ? (
                          <span className="text-xs text-[#855b18]">Salário pendente</span>
                        ) : (
                          <>
                            {money(value)}
                            {p.hourly != null && (
                              <span className="block text-[11px] font-semibold text-muted">
                                {money(p.hourly)} / hora
                              </span>
                            )}
                          </>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex justify-center gap-1">
                          <button
                            type="button"
                            className={iconButton}
                            aria-label={`Editar ${p.name}`}
                            onClick={() => setEdit(p)}
                          >
                            <Icon name="edit" size={15} />
                          </button>
                          <button
                            type="button"
                            className={`${iconButton} hover:bg-[#fff0eb]! hover:text-[#a44339]!`}
                            aria-label={`Excluir ${p.name}`}
                            onClick={() => setRemove(p)}
                          >
                            <Icon name="trash" size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty
            title={
              !ready
                ? 'Carregando equipe…'
                : people.length
                  ? 'Nenhum resultado'
                  : 'Equipe ainda vazia'
            }
            text={
              people.length
                ? 'Tente outro nome ou função.'
                : 'Adicione o primeiro funcionário para montar a grade.'
            }
            icon="users"
          />
        )}
        <p className="border-t border-line px-5 py-2.5 text-[11px] font-semibold text-muted">
          Custo estimado: horas contratadas × custo/hora, com extras e encargos separados.
        </p>
      </section>
      {edit && state && (
        <PersonEditor
          unit={state}
          person={edit === 'new' ? undefined : edit}
          close={() => setEdit(null)}
        />
      )}
      {remove && (
        <Modal
          title={`Excluir ${remove.name}?`}
          subtitle="Apenas a equipe ativa e os rascunhos serão alterados."
          close={() => setRemove(null)}
        >
          <SaveForm
            op="remove"
            params={{ person: remove.key }}
            success="Funcionário removido da equipe."
            close={() => setRemove(null)}
            label="Excluir funcionário"
          >
            <p className="text-sm text-muted">
              Os próximos rascunhos serão recalculados. As versões já publicadas permanecem no
              histórico.
            </p>
          </SaveForm>
        </Modal>
      )}
      {p && <Records person={p} close={() => setRecords(null)} />}
    </>
  )
}

function PersonEditor({
  unit,
  person,
  close,
}: {
  unit: Workspace
  person?: Person
  close: () => void
}) {
  return (
    <Modal
      title={person ? `Editar ${person.name}` : 'Adicionar funcionário'}
      subtitle="Use apenas dados fictícios nesta demonstração."
      close={close}
    >
      <SaveForm
        op="person"
        params={person ? { person: person.key } : undefined}
        success={person ? 'Cadastro atualizado.' : 'Funcionário adicionado à equipe.'}
        close={close}
        label={person ? 'Salvar alterações' : 'Adicionar funcionário'}
      >
        <Field label="Nome completo">
          <Input
            name="name"
            defaultValue={person?.name}
            maxLength={60}
            placeholder="Ex.: Rafa Martins"
            required
          />
        </Field>
        <WhatsappInput unit={unit} person={person} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Função principal">
            <Select name="role" defaultValue={person?.role ?? unit.roles[0]}>
              {unit.roles.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </Select>
          </Field>
          <Field label="Jornada contratual">
            <Select name="hours" defaultValue={person?.hours ?? 40}>
              {[
                ...new Set([
                  30,
                  36,
                  40,
                  ...(unit.demo?.dailyLimit ? [] : [42]),
                  ...(person ? [person.hours] : []),
                ]),
              ]
                .sort((a, b) => a - b)
                .map((h) => (
                  <option value={h} key={h}>
                    5×2 · {h} h
                  </option>
                ))}
            </Select>
          </Field>
          <Field label="Custo por hora (R$)">
            <Input
              type="number"
              name="hourly"
              min={0}
              max={1000}
              step=".01"
              defaultValue={person?.hourly ?? ''}
              placeholder="Opcional"
            />
          </Field>
          <Field label="Salário mensal (se não houver custo/hora)">
            <Input
              type="number"
              name="monthly"
              min={0}
              max={100000}
              step=".01"
              defaultValue={person?.monthly ?? ''}
              placeholder="Opcional"
            />
          </Field>
          <Field label="Encargos (%)">
            <Input
              type="number"
              name="charges"
              min={0}
              max={300}
              step=".01"
              defaultValue={person?.charges ?? 0}
            />
          </Field>
          <Field label="Extras semanais (R$)">
            <Input
              type="number"
              name="extras"
              min={0}
              max={20000}
              step=".01"
              defaultValue={person?.extras ?? 0}
            />
          </Field>
        </div>
        <fieldset className="rounded-lg border border-line px-3 py-2">
          <legend className="px-1 text-xs font-extrabold">Habilitações adicionais</legend>
          <div className="flex flex-wrap gap-2.5">
            {unit.roles.map((r) => (
              <label key={r} className="flex items-center gap-1.5 text-xs text-muted">
                <input
                  type="checkbox"
                  name="skills"
                  value={r}
                  defaultChecked={person?.skills.includes(r) && person.role !== r}
                />
                {r}
              </label>
            ))}
          </div>
        </fieldset>
      </SaveForm>
    </Modal>
  )
}

export function Records({
  person,
  close,
  personal = false,
}: {
  person: Person
  close: () => void
  personal?: boolean
}) {
  const { mutate, busy } = useWorkspace()
  return (
    <Modal
      title={`Disponibilidade · ${person.name}`}
      subtitle="Preferências orientam sugestões. Indisponibilidades e ajustes acordados bloqueiam alocação na faixa."
      close={close}
    >
      <ul className="mb-4 divide-y divide-line border-b border-line">
        {person.windows.map((w, i) => (
          <li
            key={`${w.day}-${w.start}-${i}`}
            className="flex items-center justify-between gap-2 py-2"
          >
            <div>
              <p className="text-xs font-extrabold">
                {w.label} · {recordNames[w.kind]}
              </p>
              <p className="text-[11px] text-muted">
                {days[w.day]} {w.start}–{w.end}
                {w.from || w.until
                  ? ` · ${w.from || 'sem início definido'} a ${w.until || 'sem fim definido'}`
                  : ''}
              </p>
            </div>
            {(!personal || w.kind !== 'agreed') && (
              <button
                type="button"
                disabled={busy}
                aria-label={`Remover ${w.label}`}
                className={iconButton}
                onClick={() => {
                  const f = new FormData()
                  f.set('op', 'window')
                  f.set('person', person.key)
                  f.set('kind', 'remove')
                  f.set('index', String(i))
                  mutate(f, 'Registro removido.')
                }}
              >
                <Icon name="trash" size={15} />
              </button>
            )}
          </li>
        ))}
        {!person.windows.length && (
          <li className="py-3 text-xs text-muted">Nenhum registro para este funcionário.</li>
        )}
      </ul>
      <SaveForm
        op="window"
        params={{ person: person.key }}
        success="Disponibilidade registrada."
        label="Adicionar registro"
      >
        <div className="grid grid-cols-2 gap-3">
          <Field label="Tipo">
            <Select name="kind">
              {Object.entries(recordNames)
                .filter(([value]) => !personal || value !== 'agreed')
                .map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
            </Select>
          </Field>
          <Field label="Dia">
            <Select name="day">
              {longDays.map((label, i) => (
                <option key={label} value={i}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Início">
            <Input name="start" type="time" defaultValue="08:00" required />
          </Field>
          <Field label="Fim">
            <Input name="end" type="time" defaultValue="12:00" required />
          </Field>
          <Field label="Válido a partir de (opcional)">
            <Input name="from" type="date" />
          </Field>
          <Field label="Válido até (opcional)">
            <Input name="until" type="date" />
          </Field>
          <Field label="Rótulo curto" className="col-span-2">
            <Input name="label" maxLength={90} placeholder="Ex.: Sábado até 14h" />
          </Field>
        </div>
        <p className="text-xs text-muted">
          Registre somente o horário. Não inclua diagnósticos, documentos ou justificativas
          clínicas.
        </p>
      </SaveForm>
      <div className="mt-3">
        <button type="button" className={secondary} onClick={close}>
          Concluir
        </button>
      </div>
    </Modal>
  )
}
