import { useState, useEffect, useMemo } from 'react'
import {
  Wrench,
  Clock,
  PlayCircle,
  CheckCircle2,
  Printer,
  AlertTriangle,
  ArrowRight,
  Filter,
  Search,
  Calendar,
  User,
  Trash2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import {
  listarOrdensServico,
  atualizarStatusOS,
  excluirOrdemServico,
} from '@/services/ordensServico'
import { carregarConfiguracaoEmpresa } from '@/services/configuracoes'
import { OrdemServicoModal } from '@/components/OrdemServicoModal'
import type { OrdemServico, EmpresaConfig } from '@/types'

export default function FilaProducaoPage() {
  const [ordens, setOrdens] = useState<OrdemServico[]>([])
  const [empresa, setEmpresa] = useState<EmpresaConfig>({ nome: 'Gestão Comercial Integrada' })
  const [loading, setLoading] = useState(true)
  const [termoBusca, setTermoBusca] = useState('')
  const [filtroStatus, setFiltroStatus] = useState<string>('todos')

  // Modal de Impressão 96mm x 200mm
  const [osModalOrdem, setOsModalOrdem] = useState<OrdemServico | null>(null)

  useEffect(() => {
    document.title = 'Fila de Produção (OS) | Gestão Comercial'
    carregarDados()
  }, [])

  async function carregarDados() {
    setLoading(true)
    try {
      const [listaOs, emp] = await Promise.all([
        listarOrdensServico(),
        carregarConfiguracaoEmpresa(),
      ])
      setOrdens(listaOs)
      setEmpresa(emp)
    } catch {
      toast.error('Erro ao carregar fila de produção.')
    } finally {
      setLoading(false)
    }
  }

  // Atualizar status de uma OS
  const handleAlterarStatus = async (
    id: string,
    novoStatus: 'pendente' | 'em_execucao' | 'concluida',
  ) => {
    try {
      const atualizada = await atualizarStatusOS(id, novoStatus)
      setOrdens((prev) => prev.map((os) => (os.id === id ? atualizada : os)))
      toast.success(
        `Status da ${atualizada.numero_os || 'OS'} alterado para "${novoStatus.replace('_', ' ')}"!`,
      )
    } catch {
      toast.error('Erro ao atualizar status da OS.')
    }
  }

  // Excluir OS
  const handleExcluirOS = async (os: OrdemServico) => {
    if (!window.confirm(`Tem certeza que deseja excluir a ${os.numero_os || 'Ordem de Serviço'}?`))
      return
    try {
      await excluirOrdemServico(os.id)
      setOrdens((prev) => prev.filter((item) => item.id !== os.id))
      toast.success('Ordem de serviço removida.')
    } catch {
      toast.error('Erro ao excluir ordem de serviço.')
    }
  }

  // Filtro textual e por status
  const ordensFiltradas = useMemo(() => {
    return ordens.filter((os) => {
      const matchStatus = filtroStatus === 'todos' ? true : os.status === filtroStatus
      const matchText =
        !termoBusca.trim() ||
        (os.numero_os && os.numero_os.toLowerCase().includes(termoBusca.toLowerCase())) ||
        (os.cliente_nome && os.cliente_nome.toLowerCase().includes(termoBusca.toLowerCase())) ||
        (os.descricao && os.descricao.toLowerCase().includes(termoBusca.toLowerCase())) ||
        (os.responsavel && os.responsavel.toLowerCase().includes(termoBusca.toLowerCase()))
      return matchStatus && matchText
    })
  }, [ordens, termoBusca, filtroStatus])

  // Fatias por coluna Kanban/Fila
  const pendentes = useMemo(
    () => ordensFiltradas.filter((o) => o.status === 'pendente'),
    [ordensFiltradas],
  )
  const emExecucao = useMemo(
    () => ordensFiltradas.filter((o) => o.status === 'em_execucao'),
    [ordensFiltradas],
  )
  const concluidas = useMemo(
    () => ordensFiltradas.filter((o) => o.status === 'concluida'),
    [ordensFiltradas],
  )

  const getPrioridadeBadge = (p: string) => {
    switch (p) {
      case 'urgente':
        return (
          <Badge variant="destructive" className="text-[10px] uppercase font-bold">
            Urgente
          </Badge>
        )
      case 'alta':
        return (
          <Badge className="bg-orange-600 hover:bg-orange-700 text-[10px] uppercase font-bold text-white">
            Alta
          </Badge>
        )
      case 'normal':
        return (
          <Badge variant="secondary" className="text-[10px] uppercase font-bold">
            Normal
          </Badge>
        )
      default:
        return (
          <Badge variant="outline" className="text-[10px] uppercase">
            Baixa
          </Badge>
        )
    }
  }

  return (
    <div className="container mx-auto px-4 py-8 space-y-6 max-w-7xl">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight flex items-center gap-2">
            <Wrench className="size-8 text-primary" />
            Fila de Produção (Ordens de Serviço)
          </h1>
          <p className="text-muted-foreground mt-1">
            Acompanhe e movimente o status das ordens de serviço (Pendente, Em Execução e Concluída)
            com impressão no formato vertical 96mm × 200mm.
          </p>
        </div>
      </div>

      {/* Barra de Filtros */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            type="search"
            value={termoBusca}
            onChange={(e) => setTermoBusca(e.target.value)}
            placeholder="Buscar por Nº OS, cliente, responsável ou descrição..."
            className="pl-9 w-full bg-background"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
          <Filter className="size-4 text-muted-foreground hidden sm:block" />
          <Select value={filtroStatus} onValueChange={setFiltroStatus}>
            <SelectTrigger className="w-full sm:w-44 bg-background">
              <SelectValue placeholder="Filtrar status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos os Status</SelectItem>
              <SelectItem value="pendente">Apenas Pendentes</SelectItem>
              <SelectItem value="em_execucao">Em Execução</SelectItem>
              <SelectItem value="concluida">Concluídas</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Grade de 3 Colunas: Fila de Produção (Pendente, Em Execução, Concluída) - Critério 4 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* COLUNA 1: PENDENTE */}
        <div className="bg-amber-50/50 dark:bg-amber-950/10 border border-amber-200 dark:border-amber-900 rounded-xl p-4 flex flex-col space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-amber-200 dark:border-amber-900">
            <div className="flex items-center gap-2">
              <Clock className="size-5 text-amber-600 dark:text-amber-400" />
              <h2 className="font-bold text-base text-amber-900 dark:text-amber-200">Pendentes</h2>
            </div>
            <span className="bg-amber-200 text-amber-900 dark:bg-amber-900 dark:text-amber-200 text-xs font-extrabold px-2 py-0.5 rounded-full">
              {pendentes.length}
            </span>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto max-h-[70vh] pr-1">
            {pendentes.length === 0 ? (
              <p className="text-xs text-muted-foreground italic text-center py-6">
                Nenhuma OS pendente.
              </p>
            ) : (
              pendentes.map((os) => (
                <Card
                  key={os.id}
                  className="shadow-xs hover:shadow-sm transition-shadow border-l-4 border-l-amber-500"
                >
                  <CardHeader className="p-3 pb-2 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-sm font-mono">
                        {os.numero_os || `OS-${os.id.slice(0, 6)}`}
                      </span>
                      {getPrioridadeBadge(os.prioridade)}
                    </div>
                    <CardTitle className="text-sm font-bold text-foreground">
                      {os.cliente_nome || 'Cliente não informado'}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-3 pt-0 text-xs space-y-2">
                    <p className="text-muted-foreground line-clamp-2">
                      {os.descricao || 'Sem descrição técnica.'}
                    </p>

                    <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t">
                      <span className="flex items-center gap-1 font-medium text-amber-800 dark:text-amber-400">
                        <Calendar className="size-3" /> Prev: {os.previsao || 'S/N'}
                      </span>
                      {os.responsavel && (
                        <span className="flex items-center gap-1 truncate max-w-[120px]">
                          <User className="size-3" /> {os.responsavel}
                        </span>
                      )}
                    </div>

                    {/* Ações da OS */}
                    <div className="flex items-center justify-between pt-2 border-t gap-1">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setOsModalOrdem(os)}
                        className="h-7 px-2 text-[11px] gap-1"
                        title="Imprimir formato vertical 96mm x 200mm"
                      >
                        <Printer className="size-3" />
                        <span>Imprimir</span>
                      </Button>

                      <div className="flex items-center gap-1">
                        <Button
                          size="sm"
                          onClick={() => handleAlterarStatus(os.id, 'em_execucao')}
                          className="h-7 px-2 text-[11px] gap-1 bg-blue-600 hover:bg-blue-700 text-white"
                          title="Iniciar produção"
                        >
                          <span>Iniciar</span>
                          <ArrowRight className="size-3" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => handleExcluirOS(os)}
                          className="size-7 text-destructive hover:text-destructive"
                          aria-label="Excluir OS"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>

        {/* COLUNA 2: EM EXECUÇÃO */}
        <div className="bg-blue-50/50 dark:bg-blue-950/10 border border-blue-200 dark:border-blue-900 rounded-xl p-4 flex flex-col space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-blue-200 dark:border-blue-900">
            <div className="flex items-center gap-2">
              <PlayCircle className="size-5 text-blue-600 dark:text-blue-400" />
              <h2 className="font-bold text-base text-blue-900 dark:text-blue-200">Em Execução</h2>
            </div>
            <span className="bg-blue-200 text-blue-900 dark:bg-blue-900 dark:text-blue-200 text-xs font-extrabold px-2 py-0.5 rounded-full">
              {emExecucao.length}
            </span>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto max-h-[70vh] pr-1">
            {emExecucao.length === 0 ? (
              <p className="text-xs text-muted-foreground italic text-center py-6">
                Nenhuma OS em execução no momento.
              </p>
            ) : (
              emExecucao.map((os) => (
                <Card
                  key={os.id}
                  className="shadow-xs hover:shadow-sm transition-shadow border-l-4 border-l-blue-500"
                >
                  <CardHeader className="p-3 pb-2 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-sm font-mono">
                        {os.numero_os || `OS-${os.id.slice(0, 6)}`}
                      </span>
                      {getPrioridadeBadge(os.prioridade)}
                    </div>
                    <CardTitle className="text-sm font-bold text-foreground">
                      {os.cliente_nome || 'Cliente não informado'}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-3 pt-0 text-xs space-y-2">
                    <p className="text-muted-foreground line-clamp-2">
                      {os.descricao || 'Sem descrição técnica.'}
                    </p>

                    <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t">
                      <span className="flex items-center gap-1 font-medium text-blue-800 dark:text-blue-400">
                        <Calendar className="size-3" /> Prev: {os.previsao || 'S/N'}
                      </span>
                      {os.responsavel && (
                        <span className="flex items-center gap-1 truncate max-w-[120px]">
                          <User className="size-3" /> {os.responsavel}
                        </span>
                      )}
                    </div>

                    {/* Ações da OS */}
                    <div className="flex items-center justify-between pt-2 border-t gap-1">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setOsModalOrdem(os)}
                        className="h-7 px-2 text-[11px] gap-1"
                        title="Imprimir formato vertical 96mm x 200mm"
                      >
                        <Printer className="size-3" />
                        <span>Imprimir</span>
                      </Button>

                      <div className="flex items-center gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleAlterarStatus(os.id, 'pendente')}
                          className="h-7 px-2 text-[11px]"
                          title="Voltar para pendente"
                        >
                          Pendente
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleAlterarStatus(os.id, 'concluida')}
                          className="h-7 px-2 text-[11px] gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                          title="Concluir ordem"
                        >
                          <CheckCircle2 className="size-3" />
                          <span>Concluir</span>
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>

        {/* COLUNA 3: CONCLUÍDA */}
        <div className="bg-emerald-50/50 dark:bg-emerald-950/10 border border-emerald-200 dark:border-emerald-900 rounded-xl p-4 flex flex-col space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-emerald-200 dark:border-emerald-900">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="size-5 text-emerald-600 dark:text-emerald-400" />
              <h2 className="font-bold text-base text-emerald-900 dark:text-emerald-200">
                Concluídas
              </h2>
            </div>
            <span className="bg-emerald-200 text-emerald-900 dark:bg-emerald-900 dark:text-emerald-200 text-xs font-extrabold px-2 py-0.5 rounded-full">
              {concluidas.length}
            </span>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto max-h-[70vh] pr-1">
            {concluidas.length === 0 ? (
              <p className="text-xs text-muted-foreground italic text-center py-6">
                Nenhuma OS concluída no momento.
              </p>
            ) : (
              concluidas.map((os) => (
                <Card
                  key={os.id}
                  className="shadow-xs hover:shadow-sm transition-shadow border-l-4 border-l-emerald-500 opacity-90"
                >
                  <CardHeader className="p-3 pb-2 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-sm font-mono">
                        {os.numero_os || `OS-${os.id.slice(0, 6)}`}
                      </span>
                      {getPrioridadeBadge(os.prioridade)}
                    </div>
                    <CardTitle className="text-sm font-bold text-foreground">
                      {os.cliente_nome || 'Cliente não informado'}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-3 pt-0 text-xs space-y-2">
                    <p className="text-muted-foreground line-clamp-2">
                      {os.descricao || 'Sem descrição técnica.'}
                    </p>

                    <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t">
                      <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                        ✓ Finalizado
                      </span>
                      {os.responsavel && (
                        <span className="truncate max-w-[120px]">Téc: {os.responsavel}</span>
                      )}
                    </div>

                    {/* Ações da OS */}
                    <div className="flex items-center justify-between pt-2 border-t gap-1">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setOsModalOrdem(os)}
                        className="h-7 px-2 text-[11px] gap-1"
                        title="Imprimir formato vertical 96mm x 200mm"
                      >
                        <Printer className="size-3" />
                        <span>Imprimir</span>
                      </Button>

                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleAlterarStatus(os.id, 'em_execucao')}
                        className="h-7 px-2 text-[11px]"
                        title="Reabrir para execução"
                      >
                        Reabrir
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Modal de Impressão da OS no Formato Vertical 96mm × 200mm com Espaço para Logo (Critério 4) */}
      <OrdemServicoModal
        ordemServico={osModalOrdem}
        empresa={empresa}
        open={Boolean(osModalOrdem)}
        onClose={() => setOsModalOrdem(null)}
      />
    </div>
  )
}
