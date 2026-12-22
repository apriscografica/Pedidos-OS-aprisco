import { useState, useEffect, useMemo } from 'react'
import {
  Package,
  Wrench,
  Search,
  Plus,
  Edit2,
  Trash2,
  Filter,
  DollarSign,
  Boxes,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { toast } from 'sonner'
import { listarProdutos, criarProduto, atualizarProduto, excluirProduto } from '@/services/produtos'
import type { Produto } from '@/types'

export default function ProdutosPage() {
  const [produtos, setProdutos] = useState<Produto[]>([])
  const [loading, setLoading] = useState(true)
  const [termoBusca, setTermoBusca] = useState('')
  const [filtroTipo, setFiltroTipo] = useState<'todos' | 'produto' | 'servico'>('todos')

  // Modal Cadastro / Edição
  const [modalOpen, setModalOpen] = useState(false)
  const [itemEditando, setItemEditando] = useState<Produto | null>(null)
  const [formNome, setFormNome] = useState('')
  const [formTipo, setFormTipo] = useState<'produto' | 'servico'>('produto')
  const [formQuantidade, setFormQuantidade] = useState<string>('0')
  const [formPreco, setFormPreco] = useState<string>('')
  const [formDescricao, setFormDescricao] = useState('')
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    document.title = 'Produtos e Serviços | Gestão Comercial'
    carregarProdutos()
  }, [])

  async function carregarProdutos() {
    setLoading(true)
    try {
      const lista = await listarProdutos()
      setProdutos(lista)
    } catch {
      toast.error('Erro ao carregar catálogo de produtos e serviços.')
    } finally {
      setLoading(false)
    }
  }

  // Filtragem combinada: busca textual + filtro de tipo
  const itensFiltrados = useMemo(() => {
    return produtos.filter((p) => {
      const bateTipo = filtroTipo === 'todos' ? true : p.tipo === filtroTipo
      const bateBusca =
        !termoBusca.trim() ||
        p.nome.toLowerCase().includes(termoBusca.toLowerCase()) ||
        (p.descricao && p.descricao.toLowerCase().includes(termoBusca.toLowerCase()))
      return bateTipo && bateBusca
    })
  }, [produtos, termoBusca, filtroTipo])

  const handleNovo = () => {
    setItemEditando(null)
    setFormNome('')
    setFormTipo('produto')
    setFormQuantidade('0')
    setFormPreco('')
    setFormDescricao('')
    setModalOpen(true)
  }

  const handleEditar = (p: Produto) => {
    setItemEditando(p)
    setFormNome(p.nome)
    setFormTipo(p.tipo)
    setFormQuantidade(String(p.quantidade || 0))
    setFormPreco(String(p.preco || ''))
    setFormDescricao(p.descricao || '')
    setModalOpen(true)
  }

  const handleSalvar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formNome.trim()) {
      toast.error('Informe o nome do item.')
      return
    }

    const precoNum = parseFloat(formPreco.replace(',', '.'))
    if (isNaN(precoNum) || precoNum < 0) {
      toast.error('Informe um preço válido.')
      return
    }

    const qtdNum = parseInt(formQuantidade, 10) || 0

    setSalvando(true)
    try {
      if (itemEditando) {
        const atualizado = await atualizarProduto(itemEditando.id, {
          nome: formNome.trim(),
          tipo: formTipo,
          quantidade: qtdNum,
          preco: precoNum,
          descricao: formDescricao.trim(),
        })
        setProdutos((prev) => prev.map((item) => (item.id === atualizado.id ? atualizado : item)))
        toast.success(`"${atualizado.nome}" atualizado!`)
      } else {
        const novo = await criarProduto({
          nome: formNome.trim(),
          tipo: formTipo,
          quantidade: qtdNum,
          preco: precoNum,
          descricao: formDescricao.trim(),
        })
        setProdutos((prev) => [novo, ...prev])
        toast.success(`"${novo.nome}" cadastrado com sucesso!`)
      }
      setModalOpen(false)
    } catch {
      toast.error('Erro ao salvar no banco de dados.')
    } finally {
      setSalvando(false)
    }
  }

  const handleExcluir = async (p: Produto) => {
    if (!window.confirm(`Excluir "${p.nome}" do catálogo?`)) return
    try {
      await excluirProduto(p.id)
      setProdutos((prev) => prev.filter((item) => item.id !== p.id))
      toast.success('Item removido do catálogo.')
    } catch {
      toast.error('Erro ao excluir item.')
    }
  }

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val)
  }

  return (
    <div className="container mx-auto px-4 py-8 space-y-6 max-w-7xl">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight flex items-center gap-2">
            <Package className="size-8 text-primary" />
            Produtos e Serviços
          </h1>
          <p className="text-muted-foreground mt-1">
            Catálogo comercial com tipo, quantidade e preço para alimentação dos pedidos e
            orçamentos.
          </p>
        </div>

        <Button onClick={handleNovo} className="gap-2">
          <Plus className="size-4" />
          <span>Novo Produto ou Serviço</span>
        </Button>
      </div>

      {/* Barra de Filtros e Busca Rápida */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            type="search"
            value={termoBusca}
            onChange={(e) => setTermoBusca(e.target.value)}
            placeholder="Buscar por nome ou descrição do item..."
            className="pl-9 w-full bg-background"
          />
        </div>

        {/* Filtro de Tipo: Todos, Produtos, Serviços */}
        <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
          <Filter className="size-4 text-muted-foreground hidden sm:block" />
          <Select
            value={filtroTipo}
            onValueChange={(val: 'todos' | 'produto' | 'servico') => setFiltroTipo(val)}
          >
            <SelectTrigger className="w-full sm:w-44 bg-background">
              <SelectValue placeholder="Filtrar por tipo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos os Tipos</SelectItem>
              <SelectItem value="produto">Apenas Produtos</SelectItem>
              <SelectItem value="servico">Apenas Serviços</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Tabela de Itens */}
      <Card className="shadow-sm">
        <CardHeader className="py-3 px-4 bg-muted/20 border-b flex flex-row items-center justify-between">
          <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Itens no Catálogo: {itensFiltrados.length}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <p className="p-8 text-center text-sm text-muted-foreground">Carregando catálogo...</p>
          ) : itensFiltrados.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground space-y-3">
              <p>Nenhum produto ou serviço localizado.</p>
              <Button onClick={handleNovo} variant="outline" size="sm">
                Cadastrar primeiro item
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase bg-muted/60 text-muted-foreground border-b">
                  <tr>
                    <th scope="col" className="py-3 px-4">
                      Tipo
                    </th>
                    <th scope="col" className="py-3 px-4">
                      Nome do Item
                    </th>
                    <th scope="col" className="py-3 px-4">
                      Descrição
                    </th>
                    <th scope="col" className="py-3 px-4 text-center">
                      Quantidade
                    </th>
                    <th scope="col" className="py-3 px-4 text-right">
                      Preço Unitário
                    </th>
                    <th scope="col" className="py-3 px-4 text-right">
                      Ações
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {itensFiltrados.map((item) => (
                    <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-4">
                        <Badge
                          variant={item.tipo === 'servico' ? 'secondary' : 'default'}
                          className="capitalize text-xs font-semibold gap-1"
                        >
                          {item.tipo === 'servico' ? (
                            <>
                              <Wrench className="size-3" /> Serviço
                            </>
                          ) : (
                            <>
                              <Package className="size-3" /> Produto
                            </>
                          )}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 font-bold text-foreground">{item.nome}</td>
                      <td className="py-3 px-4 text-xs text-muted-foreground max-w-xs truncate">
                        {item.descricao || '—'}
                      </td>
                      <td className="py-3 px-4 text-center font-medium">
                        {item.tipo === 'produto' ? (
                          <span>{item.quantidade || 0} un.</span>
                        ) : (
                          <span className="text-xs text-muted-foreground italic">Sob demanda</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-extrabold text-primary">
                        {formatCurrency(item.preco)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEditar(item)}
                            aria-label={`Editar ${item.nome}`}
                            title="Editar item"
                          >
                            <Edit2 className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleExcluir(item)}
                            aria-label={`Excluir ${item.nome}`}
                            className="text-destructive hover:text-destructive"
                            title="Excluir item"
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal Cadastro / Edição de Item */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {itemEditando ? `Editar Item: ${itemEditando.nome}` : 'Cadastrar Produto ou Serviço'}
            </DialogTitle>
            <DialogDescription>
              Informe os dados cadastrais para compor orçamentos e pedidos.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSalvar} className="space-y-4 pt-2">
            <div>
              <Label htmlFor="item-nome">Nome do Produto ou Serviço *</Label>
              <Input
                id="item-nome"
                value={formNome}
                onChange={(e) => setFormNome(e.target.value)}
                placeholder="Ex: Placa de Inox 200x140 ou Usinagem CNC"
                required
                autoFocus
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="item-tipo">Tipo do Item *</Label>
                <Select
                  value={formTipo}
                  onValueChange={(val: 'produto' | 'servico') => setFormTipo(val)}
                >
                  <SelectTrigger id="item-tipo" className="bg-background">
                    <SelectValue placeholder="Selecione o tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="produto">Produto</SelectItem>
                    <SelectItem value="servico">Serviço</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="item-preco">Preço Unitário (R$) *</Label>
                <Input
                  id="item-preco"
                  type="text"
                  inputMode="decimal"
                  value={formPreco}
                  onChange={(e) => setFormPreco(e.target.value)}
                  placeholder="0,00"
                  required
                />
              </div>
            </div>

            {formTipo === 'produto' && (
              <div>
                <Label htmlFor="item-qtd">Quantidade Cadastrada / Estoque Estimado</Label>
                <Input
                  id="item-qtd"
                  type="number"
                  min="0"
                  value={formQuantidade}
                  onChange={(e) => setFormQuantidade(e.target.value)}
                  placeholder="0"
                />
              </div>
            )}

            <div>
              <Label htmlFor="item-desc">Descrição Técnica / Especificações</Label>
              <Textarea
                id="item-desc"
                value={formDescricao}
                onChange={(e) => setFormDescricao(e.target.value)}
                placeholder="Detalhes, material, formato, prazo ou condições..."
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
                  : itemEditando
                    ? 'Salvar Alterações'
                    : 'Cadastrar no Catálogo'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
