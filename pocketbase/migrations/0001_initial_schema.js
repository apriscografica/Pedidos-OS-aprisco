migrate(
  (app) => {
    // 1. Clientes
    const clientes = new Collection({
      name: 'clientes',
      type: 'base',
      listRule: '',
      viewRule: '',
      createRule: '',
      updateRule: '',
      deleteRule: '',
      fields: [
        { name: 'nome', type: 'text', required: true },
        { name: 'contato', type: 'text' },
        { name: 'observacoes', type: 'text' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE INDEX idx_clientes_nome ON clientes (nome)'],
    })
    app.save(clientes)

    // 2. Produtos e Serviços
    const produtos = new Collection({
      name: 'produtos',
      type: 'base',
      listRule: '',
      viewRule: '',
      createRule: '',
      updateRule: '',
      deleteRule: '',
      fields: [
        { name: 'nome', type: 'text', required: true },
        {
          name: 'tipo',
          type: 'select',
          required: true,
          values: ['produto', 'servico'],
          maxSelect: 1,
        },
        { name: 'quantidade', type: 'number' },
        { name: 'preco', type: 'number', required: true },
        { name: 'descricao', type: 'text' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_produtos_tipo ON produtos (tipo)',
        'CREATE INDEX idx_produtos_nome ON produtos (nome)',
      ],
    })
    app.save(produtos)

    // 3. Pedidos
    const clientesCol = app.findCollectionByNameOrId('clientes')
    const pedidos = new Collection({
      name: 'pedidos',
      type: 'base',
      listRule: '',
      viewRule: '',
      createRule: '',
      updateRule: '',
      deleteRule: '',
      fields: [
        {
          name: 'cliente',
          type: 'relation',
          required: false,
          collectionId: clientesCol.id,
          maxSelect: 1,
          cascadeDelete: false,
        },
        { name: 'cliente_nome', type: 'text' },
        { name: 'itens', type: 'json' }, // array of { id, nome, tipo, quantidade, preco, subtotal }
        { name: 'subtotal', type: 'number' },
        { name: 'desconto', type: 'number' },
        { name: 'total', type: 'number', required: true },
        { name: 'data', type: 'text' }, // ISO or YYYY-MM-DD
        {
          name: 'status',
          type: 'select',
          values: ['aberto', 'concluido', 'cancelado'],
          maxSelect: 1,
        },
        { name: 'forma_pagamento', type: 'text' },
        { name: 'observacoes', type: 'text' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_pedidos_data ON pedidos (data DESC)',
        'CREATE INDEX idx_pedidos_cliente ON pedidos (cliente)',
      ],
    })
    app.save(pedidos)

    // 4. Ordens de Serviço
    const pedidosCol = app.findCollectionByNameOrId('pedidos')
    const ordens = new Collection({
      name: 'ordens_servico',
      type: 'base',
      listRule: '',
      viewRule: '',
      createRule: '',
      updateRule: '',
      deleteRule: '',
      fields: [
        {
          name: 'pedido',
          type: 'relation',
          required: true,
          collectionId: pedidosCol.id,
          maxSelect: 1,
          cascadeDelete: false,
        },
        { name: 'numero_os', type: 'text' },
        { name: 'cliente_nome', type: 'text' },
        {
          name: 'prioridade',
          type: 'select',
          required: true,
          values: ['baixa', 'normal', 'alta', 'urgente'],
          maxSelect: 1,
        },
        { name: 'previsao', type: 'text' }, // data prevista YYYY-MM-DD ou data/hora
        {
          name: 'status',
          type: 'select',
          required: true,
          values: ['pendente', 'em_execucao', 'concluida'],
          maxSelect: 1,
        },
        { name: 'descricao', type: 'text' },
        { name: 'observacoes', type: 'text' },
        { name: 'responsavel', type: 'text' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_os_status ON ordens_servico (status)',
        'CREATE INDEX idx_os_prioridade ON ordens_servico (prioridade)',
        'CREATE INDEX idx_os_pedido ON ordens_servico (pedido)',
      ],
    })
    app.save(ordens)

    // 5. Movimentações de Caixa
    const movimentacoes = new Collection({
      name: 'movimentacoes',
      type: 'base',
      listRule: '',
      viewRule: '',
      createRule: '',
      updateRule: '',
      deleteRule: '',
      fields: [
        {
          name: 'tipo',
          type: 'select',
          required: true,
          values: ['entrada', 'saida', 'atendimento'],
          maxSelect: 1,
        },
        { name: 'descricao', type: 'text', required: true },
        { name: 'valor', type: 'number' },
        { name: 'data', type: 'text', required: true }, // YYYY-MM-DD
        { name: 'categoria', type: 'text' },
        {
          name: 'pedido',
          type: 'relation',
          required: false,
          collectionId: pedidosCol.id,
          maxSelect: 1,
          cascadeDelete: false,
        },
        { name: 'observacoes', type: 'text' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_mov_data ON movimentacoes (data DESC)',
        'CREATE INDEX idx_mov_tipo ON movimentacoes (tipo)',
      ],
    })
    app.save(movimentacoes)

    // 6. Configurações da Empresa (para logo JPG, nome da empresa, contato no recibo/OS)
    const configuracoes = new Collection({
      name: 'configuracoes',
      type: 'base',
      listRule: '',
      viewRule: '',
      createRule: '',
      updateRule: '',
      deleteRule: '',
      fields: [
        { name: 'chave', type: 'text', required: true },
        { name: 'valor', type: 'text' },
        {
          name: 'logo',
          type: 'file',
          maxSelect: 1,
          mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
        },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE UNIQUE INDEX idx_config_chave ON configuracoes (chave)'],
    })
    app.save(configuracoes)
  },
  (app) => {
    const toDelete = [
      'configuracoes',
      'movimentacoes',
      'ordens_servico',
      'pedidos',
      'produtos',
      'clientes',
    ]
    for (const name of toDelete) {
      try {
        const col = app.findCollectionByNameOrId(name)
        app.delete(col)
      } catch (_) {}
    }
  },
)
