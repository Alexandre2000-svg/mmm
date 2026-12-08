/* Configuração do sistema com a sua marca (nome, cores e logo em "marca"). Edite com cuidado: é JavaScript. */
window.ZB_CONFIG = {
 "id": "oficina-mecanica",
 "nome": "Oficina Mecânica",
 "titulo": "Ordens de serviço, veículos e peças",
 "cor": "#b45309",
 "descricao": "Clientes e veículos, ordem de serviço com peças e mão de obra, quadro da oficina, OS impressa com garantia e caixa.",
 "entidades": [
  {
   "id": "clientes",
   "nome": "Cliente",
   "plural": "Clientes",
   "campos": [
    {
     "id": "nome",
     "rotulo": "Nome",
     "tipo": "texto",
     "obrig": true
    },
    {
     "id": "telefone",
     "rotulo": "Telefone / WhatsApp",
     "tipo": "tel"
    },
    {
     "id": "email",
     "rotulo": "E-mail",
     "tipo": "email"
    },
    {
     "id": "obs",
     "rotulo": "Observações",
     "tipo": "longo"
    }
   ],
   "colunas": [
    "nome",
    "telefone"
   ],
   "ordem": "nome",
   "exN": 10,
   "periodo": null
  },
  {
   "id": "veiculos",
   "nome": "Veículo",
   "plural": "Veículos",
   "titulo": "placa",
   "ordem": "placa",
   "periodo": null,
   "exN": 12,
   "campos": [
    {
     "id": "placa",
     "rotulo": "Placa",
     "tipo": "texto",
     "obrig": true,
     "exFixo": [
      "ABC1D23",
      "QRS4T56",
      "BRA2E19",
      "XYZ9K87",
      "MNO3P45",
      "FGH6J78",
      "JKL5M12",
      "TUV8W34",
      "DEF7G90",
      "PQR1S11",
      "HIJ4K22",
      "WXY6Z33"
     ]
    },
    {
     "id": "modelo",
     "rotulo": "Modelo",
     "tipo": "texto",
     "obrig": true,
     "ex": [
      "Hatch 1.0 2018",
      "Sedã 1.6 2020",
      "Picape diesel 2016",
      "SUV 2.0 2021",
      "Utilitário 2015",
      "Hatch 1.4 2012"
     ]
    },
    {
     "id": "dono",
     "rotulo": "Dono",
     "tipo": "ref",
     "ref": "clientes"
    },
    {
     "id": "km",
     "rotulo": "Km atual",
     "tipo": "numero",
     "faixa": [
      20000,
      180000
     ]
    },
    {
     "id": "obs",
     "rotulo": "Observações",
     "tipo": "longo"
    }
   ],
   "colunas": [
    "placa",
    "modelo",
    "dono",
    "km"
   ]
  },
  {
   "id": "equipe",
   "nome": "Técnico",
   "plural": "Equipe",
   "ordem": "nome",
   "periodo": null,
   "exN": 3,
   "campos": [
    {
     "id": "nome",
     "rotulo": "Nome",
     "tipo": "texto",
     "obrig": true
    },
    {
     "id": "funcao",
     "rotulo": "Função",
     "tipo": "texto",
     "exFixo": [
      "Mecânico",
      "Mecânico",
      "Eletricista automotivo"
     ]
    },
    {
     "id": "telefone",
     "rotulo": "Telefone",
     "tipo": "tel"
    },
    {
     "id": "ativo",
     "rotulo": "Ativo",
     "tipo": "simnao",
     "padrao": true,
     "exProb": 1
    }
   ],
   "colunas": [
    "nome",
    "funcao",
    "telefone",
    "ativo"
   ]
  },
  {
   "id": "ordens",
   "nome": "Ordem de serviço",
   "fem": true,
   "plural": "Ordens de serviço",
   "titulo": "cliente",
   "exN": 70,
   "ordem": "-entrada",
   "vista": "kanban",
   "campos": [
    {
     "id": "cliente",
     "rotulo": "Cliente",
     "tipo": "ref",
     "obrig": true,
     "ref": "clientes"
    },
    {
     "id": "veiculo",
     "rotulo": "Veículo",
     "tipo": "ref",
     "ref": "veiculos"
    },
    {
     "id": "entrada",
     "rotulo": "Entrada",
     "tipo": "data",
     "obrig": true,
     "padrao": "hoje",
     "exDias": [
      -85,
      0
     ],
     "exHoje": 0.06
    },
    {
     "id": "previsao",
     "rotulo": "Previsão de entrega",
     "tipo": "data",
     "exDias": [
      -70,
      15
     ],
     "exApos": [
      "entrada",
      2,
      12
     ]
    },
    {
     "id": "descricao",
     "rotulo": "Defeito / pedido do cliente",
     "tipo": "longo",
     "obrig": true,
     "ex": [
      "Barulho na suspensão dianteira",
      "Troca de óleo e filtros",
      "Freio rangendo",
      "Luz da injeção acesa",
      "Revisão dos 60 mil km",
      "Ar-condicionado não gela",
      "Embreagem patinando"
     ]
    },
    {
     "id": "itens",
     "rotulo": "Peças e serviços",
     "tipo": "itens",
     "ex": [
      [
       "Troca de óleo (mão de obra)",
       60
      ],
      [
       "Óleo 5W30 (litro)",
       42,
       4
      ],
      [
       "Filtro de óleo",
       38
      ],
      [
       "Pastilha de freio (jogo)",
       160
      ],
      [
       "Disco de freio (par)",
       380
      ],
      [
       "Amortecedor dianteiro",
       420,
       2
      ],
      [
       "Mão de obra suspensão",
       250
      ],
      [
       "Scanner / diagnóstico",
       120
      ],
      [
       "Kit embreagem",
       890
      ],
      [
       "Higienização do ar",
       150
      ]
     ],
     "exMax": 3
    },
    {
     "id": "status",
     "rotulo": "Situação",
     "tipo": "sel",
     "obrig": true,
     "opcoes": [
      "Orçamento",
      "Aprovada",
      "Em andamento",
      "Aguardando peça",
      "Pronta",
      "Entregue",
      "Cancelada"
     ],
     "exPeso": [
      0.06,
      0.05,
      0.07,
      0.04,
      0.06,
      0.65,
      0.07
     ]
    },
    {
     "id": "tecnico",
     "rotulo": "Mecânico",
     "tipo": "ref",
     "ref": "equipe"
    },
    {
     "id": "pagamento",
     "rotulo": "Pagamento",
     "tipo": "sel",
     "opcoes": [
      "Pix",
      "Dinheiro",
      "Cartão de débito",
      "Cartão de crédito",
      "A receber"
     ],
     "exPeso": [
      0.42,
      0.14,
      0.16,
      0.18,
      0.1
     ]
    },
    {
     "id": "garantia",
     "rotulo": "Garantia (dias)",
     "tipo": "numero",
     "padrao": 90,
     "exFixo": [
      90
     ]
    },
    {
     "id": "obs",
     "rotulo": "Observações internas",
     "tipo": "longo"
    }
   ],
   "colunas": [
    "cliente",
    "veiculo",
    "entrada",
    "itens",
    "status"
   ],
   "filtros": [
    "status",
    "tecnico"
   ],
   "kanban": "status",
   "cartao": [
    "veiculo",
    "previsao"
   ],
   "valorKanban": "itens",
   "imprimir": {
    "titulo": "Ordem de serviço",
    "texto": "Garantia de 90 dias para peças e serviços desta OS, contada da entrega do veículo. Não cobre mau uso ou peças trazidas pelo cliente.",
    "assinaturas": [
     "Cliente",
     "Responsável"
    ]
   },
   "exAjuste": [
    {
     "se": [
      [
       "previsao",
       "passado"
      ],
      [
       "status",
       "em",
       [
        "Orçamento",
        "Aprovada",
        "Em andamento",
        "Aguardando peça",
        "Pronta"
       ]
      ]
     ],
     "campo": "status",
     "valor": [
      "Entregue",
      "Entregue",
      "Entregue",
      "Pronta"
     ]
    }
   ]
  },
  {
   "id": "despesas",
   "nome": "Despesa",
   "fem": true,
   "plural": "Despesas",
   "exN": 18,
   "campos": [
    {
     "id": "descricao",
     "rotulo": "Descrição",
     "tipo": "texto",
     "obrig": true,
     "ex": [
      "Compra de peças",
      "Aluguel do galpão",
      "Conta de luz",
      "Ferramentas",
      "Descarte de óleo",
      "Uniformes"
     ]
    },
    {
     "id": "categoria",
     "rotulo": "Categoria",
     "tipo": "sel",
     "opcoes": [
      "Peças",
      "Aluguel",
      "Contas",
      "Ferramentas",
      "Pessoal",
      "Outros"
     ]
    },
    {
     "id": "valor",
     "rotulo": "Valor",
     "tipo": "moeda",
     "obrig": true,
     "faixa": [
      40,
      900
     ]
    },
    {
     "id": "data",
     "rotulo": "Vencimento",
     "tipo": "data",
     "obrig": true,
     "padrao": "hoje",
     "exDias": [
      -80,
      15
     ]
    },
    {
     "id": "situacao",
     "rotulo": "Situação",
     "tipo": "sel",
     "opcoes": [
      "Em aberto",
      "Pago"
     ],
     "exPeso": [
      0.3,
      0.7
     ]
    }
   ],
   "colunas": [
    "descricao",
    "categoria",
    "data",
    "valor",
    "situacao"
   ],
   "filtros": [
    "situacao",
    "categoria"
   ],
   "exAjuste": [
    {
     "se": [
      "data",
      "passado"
     ],
     "campo": "situacao",
     "valor": "Pago"
    }
   ]
  }
 ],
 "painel": {
  "novos": [
   "ordens",
   "clientes"
  ],
  "cartoes": [
   {
    "rotulo": "Em aberto",
    "ent": "ordens",
    "op": "contar",
    "campo": null,
    "onde": [
     [
      "status",
      "em",
      [
       "Orçamento",
       "Aprovada",
       "Em andamento",
       "Aguardando peça",
       "Pronta"
      ]
     ]
    ]
   },
   {
    "rotulo": "Pronta para entregar",
    "ent": "ordens",
    "op": "contar",
    "campo": null,
    "onde": [
     [
      "status",
      "=",
      "Pronta"
     ]
    ]
   },
   {
    "rotulo": "Atrasadas",
    "ent": "ordens",
    "op": "contar",
    "campo": null,
    "onde": [
     [
      "status",
      "em",
      [
       "Orçamento",
       "Aprovada",
       "Em andamento",
       "Aguardando peça",
       "Pronta"
      ]
     ],
     [
      "previsao",
      "passado"
     ]
    ]
   },
   {
    "rotulo": "Entregue no mês",
    "ent": "ordens",
    "op": "somar",
    "campo": "itens",
    "onde": [
     [
      "status",
      "=",
      "Entregue"
     ],
     [
      "entrada",
      "mes"
     ]
    ]
   },
   {
    "rotulo": "A receber",
    "ent": "ordens",
    "op": "somar",
    "campo": "itens",
    "onde": [
     [
      "pagamento",
      "=",
      "A receber"
     ],
     [
      "status",
      "!=",
      "Cancelada"
     ]
    ]
   },
   {
    "rotulo": "Despesas do mês",
    "ent": "despesas",
    "op": "somar",
    "campo": "valor",
    "onde": [
     [
      "data",
      "mes"
     ]
    ]
   }
  ],
  "graficos": [
   {
    "titulo": "Faturamento por mês",
    "ent": "ordens",
    "por": "mes",
    "somar": "itens",
    "onde": [
     [
      "status",
      "=",
      "Entregue"
     ]
    ]
   },
   {
    "titulo": "Ordens de serviço por situação",
    "ent": "ordens",
    "por": "status",
    "somar": null,
    "tipo": "pizza",
    "onde": [
     [
      "status",
      "em",
      [
       "Orçamento",
       "Aprovada",
       "Em andamento",
       "Aguardando peça",
       "Pronta",
       "Pronta"
      ]
     ]
    ]
   }
  ],
  "listas": [
   {
    "titulo": "Atrasadas",
    "ent": "ordens",
    "onde": [
     [
      "status",
      "em",
      [
       "Orçamento",
       "Aprovada",
       "Em andamento",
       "Aguardando peça",
       "Pronta"
      ]
     ],
     [
      "previsao",
      "passado"
     ]
    ],
    "ordem": "previsao",
    "mostrar": [
     "previsao",
     "status"
    ],
    "valor": "itens",
    "vazio": "Nada atrasado."
   },
   {
    "titulo": "Pronta (avisar o cliente)",
    "ent": "ordens",
    "onde": [
     [
      "status",
      "=",
      "Pronta"
     ]
    ],
    "ordem": "previsao",
    "mostrar": [
     "previsao"
    ],
    "valor": "itens",
    "vazio": "Nenhuma pronta."
   }
  ]
 },
 "relatorios": [
  {
   "titulo": "Faturamento por mês",
   "ent": "ordens",
   "por": "mes",
   "somar": "itens",
   "onde": [
    [
     "status",
     "=",
     "Entregue"
    ]
   ],
   "data": "entrada"
  },
  {
   "titulo": "Faturamento por mecânico",
   "ent": "ordens",
   "por": "tecnico",
   "somar": "itens",
   "onde": [
    [
     "status",
     "=",
     "Entregue"
    ]
   ],
   "data": "entrada"
  },
  {
   "titulo": "Por forma de pagamento",
   "ent": "ordens",
   "por": "pagamento",
   "somar": "itens",
   "onde": [
    [
     "status",
     "=",
     "Entregue"
    ]
   ],
   "tipo": "pizza",
   "data": "entrada"
  },
  {
   "titulo": "Ordens de serviço por situação",
   "ent": "ordens",
   "por": "status",
   "somar": null,
   "data": "entrada"
  },
  {
   "titulo": "Melhores clientes",
   "ent": "ordens",
   "por": "cliente",
   "somar": "itens",
   "onde": [
    [
     "status",
     "!=",
     "Cancelada"
    ]
   ],
   "limite": 10,
   "data": "entrada"
  },
  {
   "titulo": "Despesas por categoria",
   "ent": "despesas",
   "por": "categoria",
   "somar": "valor",
   "tipo": "pizza"
  }
 ],
 "marca": {
  "nome": "MECÂNICA TEIXEIRA",
  "cor": "#d80e0e",
  "sub": "Mecânica e Elétrica",
  "logo": "data:image/png;base64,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"
 }
};
