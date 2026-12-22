import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  Package,
  ShoppingCart,
  Wrench,
  ArrowLeftRight,
  FileSpreadsheet,
  Menu,
  X,
  Building,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { EmpresaConfigModal } from '@/components/EmpresaConfigModal'
import { downloadXlsxFile } from '@/lib/excelExport'
import { listarClientes } from '@/services/clientes'
import { listarProdutos } from '@/services/produtos'
import { listarPedidos } from '@/services/pedidos'
import { listarOrdensServico } from '@/services/ordensServico'
import { listarMovimentacoes } from '@/services/movimentacoes'
import { toast } from 'sonner'

export default function Layout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [exportando, setExportando] = useState(false)
  const location = useLocation()

  const navLinks = [
    { to: '/', label: 'Painel', icon: LayoutDashboard },
    { to: '/clientes', label: 'Clientes', icon: Users },
    { to: '/produtos', label: 'Produtos e Serviços', icon: Package },
    { to: '/pedidos', label: 'Pedidos & Recibos', icon: ShoppingCart },
    { to: '/fila-producao', label: 'Fila de Produção (OS)', icon: Wrench },
    { to: '/movimentacoes', label: 'Movimentações de Caixa', icon: ArrowLeftRight },
  ]

  const handleExportAccessXlsx = async () => {
    setExportando(true)
    try {
      const [clientes, produtos, pedidos, ordens, movs] = await Promise.all([
        listarClientes(),
        listarProdutos(),
        listarPedidos(),
        listarOrdensServico(),
        listarMovimentacoes(),
      ])

      const sheets = [
        {
          name: 'Clientes',
          headers: ['ID', 'Nome', 'Contato', 'Observações', 'Data_Cadastro'],
          rows: clientes.map((c) => [
            c.id,
            c.nome,
            c.contato || '',
            c.observacoes || '',
            c.created || '',
          ]),
        },
        {
          name: 'Produtos_Servicos',
          headers: [
            'ID',
            'Nome',
            'Tipo',
            'Quantidade',
            'Preco_Unitario',
            'Descricao',
            'Data_Cadastro',
          ],
          rows: produtos.map((p) => [
            p.id,
            p.nome,
            p.tipo,
            p.quantidade || 0,
            p.preco,
            p.descricao || '',
            p.created || '',
          ]),
        },
        {
          name: 'Pedidos',
          headers: [
            'ID',
            'Cliente_ID',
            'Cliente_Nome',
            'Subtotal',
            'Desconto',
            'Total',
            'Data',
            'Status',
            'Forma_Pagamento',
            'Observacoes',
          ],
          rows: pedidos.map((pe) => [
            pe.id,
            pe.cliente || '',
            pe.cliente_nome || '',
            pe.subtotal || 0,
            pe.desconto || 0,
            pe.total,
            pe.data || '',
            pe.status || 'aberto',
            pe.forma_pagamento || '',
            pe.observacoes || '',
          ]),
        },
        {
          name: 'Ordens_Servico',
          headers: [
            'ID',
            'Pedido_ID',
            'Numero_OS',
            'Cliente_Nome',
            'Prioridade',
            'Previsao',
            'Status',
            'Responsavel',
            'Descricao',
          ],
          rows: ordens.map((os) => [
            os.id,
            os.pedido,
            os.numero_os || '',
            os.cliente_nome || '',
            os.prioridade,
            os.previsao || '',
            os.status,
            os.responsavel || '',
            os.descricao || '',
          ]),
        },
        {
          name: 'Movimentacoes_Caixa',
          headers: [
            'ID',
            'Data',
            'Tipo',
            'Descricao',
            'Valor',
            'Categoria',
            'Pedido_ID',
            'Observacoes',
          ],
          rows: movs.map((m) => [
            m.id,
            m.data,
            m.tipo,
            m.descricao,
            m.valor,
            m.categoria || '',
            m.pedido || '',
            m.observacoes || '',
          ]),
        },
      ]

      const dataStr = new Date().toISOString().slice(0, 10)
      downloadXlsxFile(sheets, `gestao_comercial_access_${dataStr}.xlsx`)
      toast.success(
        'Planilha Excel (.xlsx) exportada com sucesso! Pronta para importar no Microsoft Access.',
      )
    } catch {
      toast.error('Erro ao gerar a planilha Excel.')
    } finally {
      setExportando(false)
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      {/* Skip link acessibilidade */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground focus:ring-2 focus:ring-ring"
      >
        Pular para o conteúdo principal
      </a>

      {/* Header Principal */}
      <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 no-print">
        <div className="container mx-auto flex h-16 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="flex items-center gap-2.5 font-bold tracking-tight text-lg sm:text-xl"
            >
              <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
                <Building className="size-5" aria-hidden="true" />
              </div>
              <span className="leading-tight">
                Gestão Comercial{' '}
                <span className="text-muted-foreground font-medium text-xs sm:text-sm block sm:inline">
                  Integrada
                </span>
              </span>
            </Link>
          </div>

          {/* Navegação Desktop */}
          <nav aria-label="Principal" className="hidden lg:flex items-center gap-1">
            {navLinks.map((item) => {
              const Icon = item.icon
              const isActive = location.pathname === item.to
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                    isActive
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  <Icon className="size-4" aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              )
            })}
          </nav>

          {/* Ações da Barra: Exportar Excel e Config Empresa */}
          <div className="hidden sm:flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportAccessXlsx}
              disabled={exportando}
              className="gap-2 bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100 hover:text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
              title="Gera planilha .xlsx com todas as tabelas para importar no Microsoft Access"
            >
              <FileSpreadsheet className="size-4" aria-hidden="true" />
              <span>{exportando ? 'Exportando...' : 'Exportar Access (.xlsx)'}</span>
            </Button>
            <EmpresaConfigModal />
          </div>

          {/* Botão Menu Mobile */}
          <div className="flex lg:hidden items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu de navegação'}
            >
              {mobileMenuOpen ? <X className="size-6" /> : <Menu className="size-6" />}
            </Button>
          </div>
        </div>

        {/* Menu Mobile Retrátil */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-b bg-background px-4 py-3 space-y-2">
            <nav aria-label="Menu Mobile" className="flex flex-col gap-1">
              {navLinks.map((item) => {
                const Icon = item.icon
                const isActive = location.pathname === item.to
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-2 px-3 py-2.5 text-sm font-medium rounded-md transition-colors ${
                      isActive
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    }`}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
            </nav>

            <div className="pt-2 border-t flex flex-col gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setMobileMenuOpen(false)
                  handleExportAccessXlsx()
                }}
                disabled={exportando}
                className="w-full justify-start gap-2 bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
              >
                <FileSpreadsheet className="size-4" aria-hidden="true" />
                <span>{exportando ? 'Exportando...' : 'Exportar Access (.xlsx)'}</span>
              </Button>
              <div className="pt-1">
                <EmpresaConfigModal />
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Conteúdo da Página Atual */}
      <main id="main-content" className="flex-1 flex flex-col focus:outline-none">
        <Outlet />
      </main>

      {/* Rodapé Informativo */}
      <footer className="border-t py-4 text-center text-xs text-muted-foreground bg-muted/20 no-print">
        <div className="container mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>
            © {new Date().getFullYear()} Gestão Comercial Integrada • Acesso Livre e Dados Salvos no
            PocketBase
          </p>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={handleExportAccessXlsx}
              className="hover:underline text-emerald-700 dark:text-emerald-400 font-medium inline-flex items-center gap-1"
            >
              <FileSpreadsheet className="size-3" /> Exportar Planilha para o Microsoft Access
            </button>
          </div>
        </div>
      </footer>
    </div>
  )
}
