import { useState, useEffect, useMemo } from 'react'
import {
  Users,
  Search,
  UserPlus,
  Edit2,
  Trash2,
  Clock,
  ShoppingCart,
  FileText,
  Phone,
  Check,
  X,
  History,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { toast } from 'sonner'
import { listarClientes, criarCliente, atualizarCliente, excluirCliente } from '@/services/clientes'
import { listarPedidos } from '@/services/pedidos'
import type { Cliente, Pedido } from '@/types'

export default function ClientesPage() {
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [pedidos, setPedidos] = useState<Pedido[]>([])
  const [loading, setLoading] = useState(true)
  const [termoBusca, setTermoBusca] = useState('')

  // Estado do Modal de Cadastro / Edição
  const [modalOpen, setModalOpen] = useState(false)
  const [clienteEditando, setClienteEditando] = useState<Cliente | null>(null)
  const [formNome, setFormNome] = useState('')
  const [formContato, setFormContato] = useState('')
  const [formObservacoes, setFormObservacoes] = useState('')
  const [salvando, setSalvando] = useState(false)

  // Estado do Modal de Histórico de Pedidos
  const [historicoModalCliente, setHistoricoModalCliente] = useState<Cliente | null>(null)

  useEffect(() => {
    document.title = 'Clientes e Histórico | Gestão Comercial'
    carregarDados()
  }, [])

  async function carregarDados() {
    setLoading(true)
    try {
      const [listaClis, listaPeds] = await Promise.all([listarClientes(), listarPedidos()])
      setClientes(listaClis)
      setPedidos(listaPeds)
    } catch (err) {
      console.error('Erro ao carregar clientes e pedidos:', err)
      toast.error('Erro ao carregar dados dos clientes.')
    } finally {
      setLoading(false)
    }
  }

  // Busca rápida (por nome ou contato)
  const clientesFiltrados = useMemo(() => {
    if (!termoBusca.trim()) return clientes
    const query = termoBusca.toLowerCase()
    return clientes.filter(
      (c) =>
        c.nome.toLowerCase().includes(query) ||
        (c.contato && c.contato.toLowerCase().includes(query)) ||
        (c.observacoes && c.observacoes.toLowerCase().includes(query)),
    )
  }, [clientes, termoBusca])

  // Abre modal para novo cliente
  const handleNovo = () => {
    setClienteEditando(null)
    setFormNome('')
    setFormContato('')
    setFormObservacoes('')
    setModalOpen(true)
  }

  // Abre modal para editar cliente
  const handleEditar = (c: Cliente) => {
    setClienteEditando(c)
    setFormNome(c.nome)
    setFormContato(c.contato || '')
    setFormObservacoes(c.observacoes || '')
    setModalOpen(true)
  }

  // Salvar formulário
  const handleSalvar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formNome.trim()) {
      toast.error('O nome do cliente é obrigatório.')
      return
    }

    setSalvando(true)
    try {
      if (clienteEditando) {
        const atualizado = await atualizarCliente(clienteEditando.id, {
          nome: formNome.trim(),
          contato: formContato.trim(),
          observacoes: formObservacoes.trim(),
        })
        setClientes((prev) => prev.map((c) => (c.id === atualizado.id ? atualizado : c)))
        toast.success(`Cliente "${atualizado.nome}" atualizado!`)
      } else {
        const novo = await criarCliente({
          nome: formNome.trim(),
          contato: formContato.trim(),
          observacoes: formObservacoes.trim(),
        })
        setClientes((prev) => [novo, ...prev])
        toast.success(`Cliente "${novo.nome}" cadastrado com sucesso!`)
      }
      setModalOpen(false)
    } catch {
      toast.error('Erro ao salvar cliente no banco de dados.')
    } finally {
      setSalvando(false)
    }
  }

  // Excluir cliente
  const handleExcluir = async (c: Cliente) => {
    if (!window.confirm(`Tem certeza que deseja excluir o cliente "${c.nome}"?`)) return
    try {
      await excluirCliente(c.id)
      setClientes((prev) => prev.filter((item) => item.id !== c.id))
      toast.success('Cliente removido com sucesso.')
    } catch {
      toast.error('Erro ao excluir cliente.')
    }
  }

  // Pedidos de um cliente específico para o histórico
  const pedidosDoCliente = useMemo(() => {
    if (!historicoModalCliente) return []
    return pedidos.filter(
      (p) =>
        p.cliente === historicoModalCliente.id ||
        (p.cliente_nome &&
          p.cliente_nome.toLowerCase() === historicoModalCliente.nome.toLowerCase()),
    )
  }, [historicoModalCliente, pedidos])

  const formatCurrency = (val: number | undefined) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0)
  }

  return (
    <div className="container mx-auto px-4 py-8 space-y-6 max-w-7xl">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight flex items-center gap-2">
            <Users className="size-8 text-primary" />
            Cadastro de Clientes
          </h1>
          <p className="text-muted-foreground mt-1">
            Cadastre contatos, observações e consulte o histórico de pedidos de cada cliente.
          </p>
        </div>

        <Button onClick={handleNovo} className="gap-2">
          <UserPlus className="size-4" />
          <span>Cadastrar Novo Cliente</span>
        </Button>
      </div>

      {/* Barra de Busca Rápida (Critério 2) */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            type="search"
            value={termoBusca}
            onChange={(e) => setTermoBusca(e.target.value)}
            placeholder="Busca rápida por nome, telefone, e-mail ou observação..."
            className="pl-9 w-full bg-background"
          />
        </div>
        {termoBusca && (
          <Button variant="ghost" size="sm" onClick={() => setTermoBusca('')} className="text-xs">
            Limpar busca
          </Button>
        )}
      </div>

      {/* Lista / Tabela de Clientes */}
      <Card className="shadow-sm">
        <CardHeader className="py-3 px-4 bg-muted/20 border-b flex flex-row items-center justify-between">
          <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Clientes Encontrados: {clientesFiltrados.length}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <p className="p-8 text-center text-sm text-muted-foreground">Carregando clientes...</p>
          ) : clientesFiltrados.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground space-y-3">
              <p>Nenhum cliente localizado com os termos informados.</p>
              <Button onClick={handleNovo} variant="outline" size="sm">
                Cadastrar este cliente
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase bg-muted/60 text-muted-foreground border-b">
                  <tr>
                    <th scope="col" className="py-3 px-4">
                      Nome do Cliente
                    </th>
                    <th scope="col" className="py-3 px-4">
                      Contato (Telefone / E-mail)
                    </th>
                    <th scope="col" className="py-3 px-4">
                      Observações
                    </th>
                    <th scope="col" className="py-3 px-4 text-center">
                      Histórico
                    </th>
                    <th scope="col" className="py-3 px-4 text-right">
                      Ações
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {clientesFiltrados.map((cliente) => {
                    // Contagem de pedidos do cliente
                    const qtdPedidos = pedidos.filter(
                      (p) =>
                        p.cliente === cliente.id ||
                        (p.cliente_nome &&
                          p.cliente_nome.toLowerCase() === cliente.nome.toLowerCase()),
                    ).length

                    return (
                      <tr key={cliente.id} className="hover:bg-muted/30 transition-colors">
                        <td className="py-3.5 px-4 font-bold text-foreground">{cliente.nome}</td>
                        <td className="py-3.5 px-4 text-muted-foreground">
                          {cliente.contato ? (
                            <span className="flex items-center gap-1.5">
                              <Phone className="size-3.5 shrink-0" />
                              {cliente.contato}
                            </span>
                          ) : (
                            <span className="italic text-xs text-muted-foreground">
                              Não informado
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-muted-foreground max-w-xs truncate">
                          {cliente.observacoes || '—'}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setHistoricoModalCliente(cliente)}
                            className="h-8 text-xs gap-1.5"
                            title="Ver todos os pedidos deste cliente"
                          >
                            <History className="size-3.5" />
                            <span>
                              {qtdPedidos} {qtdPedidos === 1 ? 'pedido' : 'pedidos'}
                            </span>
                          </Button>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEditar(cliente)}
                              aria-label={`Editar ${cliente.nome}`}
                              title="Editar cliente"
                            >
                              <Edit2 className="size-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleExcluir(cliente)}
                              aria-label={`Excluir ${cliente.nome}`}
                              className="text-destructive hover:text-destructive"
                              title="Excluir cliente"
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal Cadastro / Edição de Cliente */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {clienteEditando
                ? `Editar Cliente: ${clienteEditando.nome}`
                : 'Cadastrar Novo Cliente'}
            </DialogTitle>
            <DialogDescription>
              Preencha o nome, dados de contato e observações comerciais.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSalvar} className="space-y-4 pt-2">
            <div>
              <Label htmlFor="cliente-nome">Nome Completo / Razão Social *</Label>
              <Input
                id="cliente-nome"
                value={formNome}
                onChange={(e) => setFormNome(e.target.value)}
                placeholder="Ex: Carlos Eduardo da Silva ou Empresa Ltda"
                required
                autoFocus
              />
            </div>

            <div>
              <Label htmlFor="cliente-contato">Contato (Telefone, WhatsApp, E-mail)</Label>
              <Input
                id="cliente-contato"
                value={formContato}
                onChange={(e) => setFormContato(e.target.value)}
                placeholder="(11) 98765-4321 / contato@cliente.com"
              />
            </div>

            <div>
              <Label htmlFor="cliente-obs">Observações</Label>
              <Textarea
                id="cliente-obs"
                value={formObservacoes}
                onChange={(e) => setFormObservacoes(e.target.value)}
                placeholder="Preferências de entrega, limite de crédito, endereço de faturamento..."
                rows={3}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={salvando}>
                {salvando
                  ? 'Salvando...'
                  : clienteEditando
                    ? 'Salvar Alterações'
                    : 'Cadastrar Cliente'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Histórico de Pedidos do Cliente (Critério 2) */}
      <Dialog
        open={Boolean(historicoModalCliente)}
        onOpenChange={(open) => !open && setHistoricoModalCliente(null)}
      >
        <DialogContent className="max-w-3xl max-h-[88vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShoppingCart className="size-5 text-primary" />
              Histórico de Pedidos: {historicoModalCliente?.nome}
            </DialogTitle>
            <DialogDescription>
              Todos os pedidos vinculados a este cliente no sistema.
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto py-2">
            {pedidosDoCliente.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <p>Nenhum pedido registrado para este cliente até o momento.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {pedidosDoCliente.map((p) => (
                  <div key={p.id} className="p-4 rounded-lg border bg-muted/20 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm">#{p.id.slice(0, 8).toUpperCase()}</span>
                        <Badge
                          variant={
                            p.status === 'concluido'
                              ? 'default'
                              : p.status === 'cancelado'
                                ? 'destructive'
                                : 'secondary'
                          }
                          className="capitalize text-[10px]"
                        >
                          {p.status || 'aberto'}
                        </Badge>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Data: <strong>{p.data || 'Hoje'}</strong> • Pagamento:{' '}
                        {p.forma_pagamento || 'Padrão'}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">
                        {Array.isArray(p.itens)
                          ? `${p.itens.length} itens no pedido`
                          : 'Itens registrados'}
                      </span>
                      <span className="font-extrabold text-base text-primary">
                        Total: {formatCurrency(p.total)}
                      </span>
                    </div>

                    {p.observacoes && (
                      <p className="text-xs text-muted-foreground italic bg-background p-1.5 rounded border">
                        Obs: {p.observacoes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end pt-3 border-t">
            <Button variant="outline" onClick={() => setHistoricoModalCliente(null)}>
              Fechar Histórico
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
