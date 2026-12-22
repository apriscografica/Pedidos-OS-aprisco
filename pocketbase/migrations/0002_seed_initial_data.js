migrate(
  (app) => {
    const clientesCol = app.findCollectionByNameOrId('clientes')
    const produtosCol = app.findCollectionByNameOrId('produtos')
    const pedidosCol = app.findCollectionByNameOrId('pedidos')
    const ordensCol = app.findCollectionByNameOrId('ordens_servico')
    const movsCol = app.findCollectionByNameOrId('movimentacoes')
    const configCol = app.findCollectionByNameOrId('configuracoes')

    // Configuração inicial da empresa
    try {
      const conf = new Record(configCol)
      conf.set('chave', 'empresa')
      conf.set(
        'valor',
        JSON.stringify({
          nome: 'Gestão Comercial Integrada',
          documento: '12.345.678/0001-90',
          telefone: '(11) 98765-4321',
          endereco: 'Av. Comercial, 1000 - Centro',
        }),
      )
      app.save(conf)
    } catch (_) {}

    // 1. Clientes Iniciais
    const cliente1 = new Record(clientesCol)
    cliente1.set('nome', 'Metalúrgica São Paulo Ltda')
    cliente1.set('contato', '(11) 3322-1100 / contato@metalurgicasp.com.br')
    cliente1.set('observacoes', 'Cliente corporativo. Pagamento via boleto ou Pix 30 dias.')
    app.save(cliente1)

    const cliente2 = new Record(clientesCol)
    cliente2.set('nome', 'Carlos Eduardo da Silva')
    cliente2.set('contato', '(11) 99123-4567 / carlosedu@email.com')
    cliente2.set('observacoes', 'Atendimento balcão frequente.')
    app.save(cliente2)

    const cliente3 = new Record(clientesCol)
    cliente3.set('nome', 'Oficina Mecânica Precision')
    cliente3.set('contato', '(11) 4455-8899 - Sr. Roberto')
    cliente3.set('observacoes', 'Retirada sempre nas quintas-feiras.')
    app.save(cliente3)

    // 2. Produtos e Serviços
    const prod1 = new Record(produtosCol)
    prod1.set('nome', 'Placa de Aço Inox 200x140mm')
    prod1.set('tipo', 'produto')
    prod1.set('quantidade', 45)
    prod1.set('preco', 120.0)
    prod1.set('descricao', 'Corte sob medida com acabamento escovado.')
    app.save(prod1)

    const prod2 = new Record(produtosCol)
    prod2.set('nome', 'Etiqueta Metálica Gravada')
    prod2.set('tipo', 'produto')
    prod2.set('quantidade', 300)
    prod2.set('preco', 25.5)
    prod2.set('descricao', 'Etiqueta em alumínio anodizado gravada a laser.')
    app.save(prod2)

    const serv1 = new Record(produtosCol)
    serv1.set('nome', 'Serviço de Usinagem CNC (Hora)')
    serv1.set('tipo', 'servico')
    serv1.set('quantidade', 0)
    serv1.set('preco', 180.0)
    serv1.set('descricao', 'Hora de máquina CNC de alta precisão.')
    app.save(serv1)

    const serv2 = new Record(produtosCol)
    serv2.set('nome', 'Manutenção e Calibração Técnica')
    serv2.set('tipo', 'servico')
    serv2.set('quantidade', 0)
    serv2.set('preco', 250.0)
    serv2.set('descricao', 'Ajuste operacional de peças com emissão de relatório.')
    app.save(serv2)

    // 3. Pedidos
    const hoje = new Date().toISOString().slice(0, 10)
    const pedido1 = new Record(pedidosCol)
    pedido1.set('cliente', cliente1.id)
    pedido1.set('cliente_nome', 'Metalúrgica São Paulo Ltda')
    pedido1.set(
      'itens',
      JSON.stringify([
        {
          id: prod1.id,
          nome: 'Placa de Aço Inox 200x140mm',
          tipo: 'produto',
          quantidade: 3,
          preco: 120.0,
          subtotal: 360.0,
        },
        {
          id: serv1.id,
          nome: 'Serviço de Usinagem CNC (Hora)',
          tipo: 'servico',
          quantidade: 2,
          preco: 180.0,
          subtotal: 360.0,
        },
      ]),
    )
    pedido1.set('subtotal', 720.0)
    pedido1.set('desconto', 40.0)
    pedido1.set('total', 680.0)
    pedido1.set('data', hoje)
    pedido1.set('status', 'concluido')
    pedido1.set('forma_pagamento', 'Pix')
    pedido1.set('observacoes', 'Entregar na fábrica matriz.')
    app.save(pedido1)

    const pedido2 = new Record(pedidosCol)
    pedido2.set('cliente', cliente2.id)
    pedido2.set('cliente_nome', 'Carlos Eduardo da Silva')
    pedido2.set(
      'itens',
      JSON.stringify([
        {
          id: serv2.id,
          nome: 'Manutenção e Calibração Técnica',
          tipo: 'servico',
          quantidade: 1,
          preco: 250.0,
          subtotal: 250.0,
        },
      ]),
    )
    pedido2.set('subtotal', 250.0)
    pedido2.set('desconto', 0.0)
    pedido2.set('total', 250.0)
    pedido2.set('data', hoje)
    pedido2.set('status', 'aberto')
    pedido2.set('forma_pagamento', 'Cartão de Crédito')
    pedido2.set('observacoes', 'Aguardando aprovação de peça reserva.')
    app.save(pedido2)

    // 4. Ordens de Serviço
    const os1 = new Record(ordensCol)
    os1.set('pedido', pedido1.id)
    os1.set('numero_os', 'OS-1001')
    os1.set('cliente_nome', 'Metalúrgica São Paulo Ltda')
    os1.set('prioridade', 'alta')
    os1.set('previsao', hoje)
    os1.set('status', 'em_execucao')
    os1.set('descricao', 'Corte e usinagem de 3 placas inox conforme desenho técnico anexo.')
    os1.set('responsavel', 'Marcio Técnico')
    os1.set('observacoes', 'Tolerância máxima 0.05mm.')
    app.save(os1)

    const os2 = new Record(ordensCol)
    os2.set('pedido', pedido2.id)
    os2.set('numero_os', 'OS-1002')
    os2.set('cliente_nome', 'Carlos Eduardo da Silva')
    os2.set('prioridade', 'normal')
    os2.set('previsao', hoje)
    os2.set('status', 'pendente')
    os2.set('descricao', 'Diagnóstico e calibração de regulador de pressão.')
    os2.set('responsavel', 'Lucas Operador')
    os2.set('observacoes', 'Testar vedação antes de liberar.')
    app.save(os2)

    // 5. Movimentações de Caixa
    const mov1 = new Record(movsCol)
    mov1.set('tipo', 'entrada')
    mov1.set('descricao', 'Recebimento Pedido #001 - Metalúrgica SP')
    mov1.set('valor', 680.0)
    mov1.set('data', hoje)
    mov1.set('categoria', 'Vendas e Pedidos')
    mov1.set('pedido', pedido1.id)
    app.save(mov1)

    const mov2 = new Record(movsCol)
    mov2.set('tipo', 'saida')
    mov2.set('descricao', 'Compra de insumos de corte e brocas de usinagem')
    mov2.set('valor', 145.5)
    mov2.set('data', hoje)
    mov2.set('categoria', 'Matéria Prima / Ferramental')
    app.save(mov2)

    const mov3 = new Record(movsCol)
    mov3.set('tipo', 'atendimento')
    mov3.set('descricao', 'Atendimento balcão e orçamento presencial')
    mov3.set('valor', 0.01)
    mov3.set('data', hoje)
    mov3.set('categoria', 'Atendimentos')
    mov3.set('observacoes', 'Cliente interessado em lote de 50 placas para próximo mês.')
    app.save(mov3)
  },
  (app) => {
    // down logic is handled by dropping collections in 0001 if rolled back
  },
)
