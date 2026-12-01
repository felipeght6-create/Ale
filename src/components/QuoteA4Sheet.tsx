import React, { forwardRef } from 'react';
import { CompanyProfile, Quote } from '../types';
import { clampNonNegative, formatCurrency, formatDateBR, formatM2, formatNumberBR, round2 } from '../utils/formatters';

export const DEFAULT_LIGHT_LOGO = '/src/assets/images/ale_pinturas_logo_transparent.png';

interface QuoteA4SheetProps {
  quote: Omit<Quote, 'id' | 'ownerId'> & { id?: string };
  company: Omit<CompanyProfile, 'ownerId'>;
}

export const QuoteA4Sheet = forwardRef<HTMLDivElement, QuoteA4SheetProps>(
  ({ quote, company }, ref) => {
    const logoSrc = company.logoDataUrl ? company.logoDataUrl : DEFAULT_LIGHT_LOGO;
    const cashSavings = Math.max(0, quote.grandTotalCard - quote.grandTotalCash);
    const emissionDate = formatDateBR(quote.createdAt);
    const materialsList = quote.includeMaterials ? quote.materials || [] : [];
    const materialsTotal = quote.includeMaterials
      ? materialsList.length > 0
        ? round2(materialsList.reduce((sum, item) => sum + clampNonNegative(item.total), 0))
        : clampNonNegative(quote.materialsEstimate)
      : 0;
    const laborTotalCash = round2(Math.max(0, quote.grandTotalCash - materialsTotal));
    const laborTotalCard = round2(Math.max(0, quote.grandTotalCard - materialsTotal));

    return (
      <div
        ref={ref}
        style={{
          width: '794px',
          minHeight: '1123px',
          backgroundColor: '#FFFFFF',
          color: '#0F172A',
          fontFamily: "'Plus Jakarta Sans', sans-serif",
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <div>
          {/* Top Architectural Header */}
          <div
            style={{
              backgroundColor: '#0F172A',
              color: '#FFFFFF',
              padding: '28px 36px 24px 36px',
              borderBottom: '5px solid #FACC15',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '24px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
              <img
                src={logoSrc}
                alt={company.companyName || 'ALE Pinturas'}
                referrerPolicy="no-referrer"
                style={{
                  height: '68px',
                  width: 'auto',
                  maxWidth: '175px',
                  objectFit: 'contain',
                  display: 'block',
                  flexShrink: 0,
                }}
              />
              <div>
                <div
                  style={{
                    fontFamily: "'Outfit', sans-serif",
                    fontSize: '24px',
                    fontWeight: 800,
                    letterSpacing: '-0.02em',
                    color: '#FFFFFF',
                    lineHeight: 1.15,
                  }}
                >
                  {company.companyName || 'ALE Pinturas'}
                </div>
                {company.painterName && (
                  <div style={{ fontSize: '12px', color: '#E4E4E7', marginTop: '3px' }}>
                    Responsável: <strong style={{ color: '#FACC15' }}>{company.painterName}</strong>
                    {company.document ? ` · ${company.document}` : ''}
                  </div>
                )}
                <div style={{ fontSize: '12px', color: '#A1A1AA', marginTop: '2px' }}>
                  {[company.phone, company.city].filter(Boolean).join(' · ')}
                </div>
              </div>
            </div>

            <div style={{ textAlign: 'right', flexShrink: 0 }}>
              <div
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                  color: '#FACC15',
                  textTransform: 'uppercase',
                }}
              >
                Proposta de Orçamento
              </div>
              <div
                style={{
                  fontFamily: 'Arial, Helvetica, sans-serif',
                  fontSize: '20px',
                  fontWeight: 700,
                  color: '#FFFFFF',
                  marginTop: '2px',
                }}
              >
                {quote.quoteNumber}
              </div>
              <div style={{ fontSize: '11px', color: '#D4D4D8', marginTop: '4px' }}>
                Emissão: <strong style={{ fontFamily: 'Arial, Helvetica, sans-serif', fontWeight: 700, color: '#FFFFFF' }}>{emissionDate}</strong> · Validade: <strong style={{ fontFamily: 'Arial, Helvetica, sans-serif', fontWeight: 700, color: '#FFFFFF' }}>{quote.validityDays} dias</strong>
              </div>
            </div>
          </div>

          {/* Body Content */}
          <div style={{ padding: '26px 36px' }}>
            {/* Client Card */}
            <div
              style={{
                backgroundColor: '#FAFAFA',
                border: '1px solid #E4E4E7',
                borderRadius: '10px',
                padding: '16px 20px',
                marginBottom: '22px',
              }}
            >
              <div
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  color: '#71717A',
                  textTransform: 'uppercase',
                  marginBottom: '10px',
                }}
              >
                Dados do Cliente e Imóvel
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1.4fr 1fr 1fr',
                  gap: '14px',
                }}
              >
                <div>
                  <div style={{ fontSize: '11px', color: '#71717A' }}>Cliente</div>
                  <div style={{ fontSize: '14px', fontWeight: 700, color: '#0F172A', marginTop: '2px' }}>
                    {quote.clientName || 'Cliente não informado'}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: '#71717A' }}>Telefone / WhatsApp</div>
                  <div
                    style={{
                      fontFamily: 'Arial, Helvetica, sans-serif',
                      fontSize: '13px',
                      fontWeight: 700,
                      color: '#0F172A',
                      marginTop: '2px',
                    }}
                  >
                    {quote.clientPhone || '—'}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: '#71717A' }}>Bairro · Imóvel</div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: '#0F172A', marginTop: '2px' }}>
                    {quote.clientNeighborhood || '—'} · {quote.propertyType}
                  </div>
                </div>
              </div>
              {quote.clientAddress && (
                <div
                  style={{
                    marginTop: '10px',
                    paddingTop: '10px',
                    borderTop: '1px solid #E4E4E7',
                    fontSize: '12px',
                    color: '#3F3F46',
                  }}
                >
                  <strong style={{ color: '#0F172A' }}>Endereço:</strong> {quote.clientAddress}
                </div>
              )}
            </div>

            {/* Section 1: Áreas e Metragem */}
            <div style={{ marginBottom: '22px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '10px',
                }}
              >
                <div
                  style={{
                    fontFamily: "'Outfit', sans-serif",
                    fontSize: '15px',
                    fontWeight: 700,
                    color: '#0F172A',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <span
                    style={{
                      display: 'inline-block',
                      width: '10px',
                      height: '10px',
                      backgroundColor: '#FACC15',
                      borderRadius: '2px',
                    }}
                  />
                  1. Levantamento de Áreas e Pintura
                </div>
                <div
                  style={{
                    fontFamily: 'Arial, Helvetica, sans-serif',
                    fontSize: '12px',
                    fontWeight: 700,
                    color: '#0F172A',
                    backgroundColor: '#FEF9C3',
                    border: '1px solid #FDE047',
                    padding: '3px 10px',
                    borderRadius: '6px',
                  }}
                >
                  Área Total: {formatM2(quote.totalAreaM2)}
                </div>
              </div>

              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: '12px',
                  border: '1px solid #E4E4E7',
                }}
              >
                <thead>
                  <tr style={{ backgroundColor: '#0F172A', color: '#FFFFFF' }}>
                    <th style={{ textAlign: 'left', padding: '9px 12px', fontWeight: 600 }}>Ambiente / Parte</th>
                    <th style={{ textAlign: 'left', padding: '9px 10px', fontWeight: 600 }}>Superfície</th>
                    <th style={{ textAlign: 'center', padding: '9px 10px', fontWeight: 600 }}>Medidas</th>
                    <th style={{ textAlign: 'center', padding: '9px 10px', fontWeight: 600 }}>Demãos</th>
                    <th style={{ textAlign: 'right', padding: '9px 12px', fontWeight: 600 }}>Área (m²)</th>
                  </tr>
                </thead>
                <tbody>
                  {quote.areas.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        style={{
                          padding: '16px',
                          textAlign: 'center',
                          color: '#71717A',
                          backgroundColor: '#FFFFFF',
                        }}
                      >
                        Nenhuma medida adicionada até o momento.
                      </td>
                    </tr>
                  ) : (
                    quote.areas.map((area, idx) => (
                      <tr
                        key={area.id}
                        style={{
                          backgroundColor: idx % 2 === 0 ? '#FFFFFF' : '#FAFAFA',
                          borderTop: '1px solid #E4E4E7',
                        }}
                      >
                        <td style={{ padding: '8px 12px', fontWeight: 600, color: '#0F172A' }}>
                          {area.name}
                          {area.deductionM2 > 0 && (
                            <span style={{ display: 'block', fontSize: '10px', fontWeight: 400, color: '#71717A' }}>
                              Desconto de vãos: -{formatNumberBR(area.deductionM2)} m²
                            </span>
                          )}
                        </td>
                        <td style={{ padding: '8px 10px', color: '#3F3F46' }}>{area.surfaceType}</td>
                        <td
                          style={{
                            padding: '8px 10px',
                            textAlign: 'center',
                            fontFamily: 'Arial, Helvetica, sans-serif',
                            fontWeight: 700,
                            fontSize: '11px',
                            color: '#3F3F46',
                          }}
                        >
                          {area.mode === 'direct'
                            ? 'Medida direta'
                            : `${formatNumberBR(area.width)}m × ${formatNumberBR(area.height)}m${
                                area.quantity > 1 ? ` (×${area.quantity})` : ''
                              }`}
                        </td>
                        <td
                          style={{
                            padding: '8px 10px',
                            textAlign: 'center',
                            fontFamily: 'Arial, Helvetica, sans-serif',
                            fontWeight: 700,
                            color: '#3F3F46',
                          }}
                        >
                          {area.coats}x
                        </td>
                        <td
                          style={{
                            padding: '8px 12px',
                            textAlign: 'right',
                            fontFamily: 'Arial, Helvetica, sans-serif',
                            fontWeight: 700,
                            color: '#0F172A',
                          }}
                        >
                          {formatNumberBR(area.areaM2)} m²
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                <tfoot>
                  <tr style={{ backgroundColor: '#F4F4F5', borderTop: '2px solid #D4D4D8' }}>
                    <td
                      colSpan={4}
                      style={{
                        padding: '9px 12px',
                        textAlign: 'right',
                        fontWeight: 700,
                        color: '#0F172A',
                      }}
                    >
                      ÁREA TOTAL
                    </td>
                    <td
                      style={{
                        padding: '9px 12px',
                        textAlign: 'right',
                        fontFamily: 'Arial, Helvetica, sans-serif',
                        fontWeight: 800,
                        fontSize: '13px',
                        color: '#0F172A',
                      }}
                    >
                      {formatM2(quote.totalAreaM2)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Section 2: Serviços Adicionais */}
            {quote.extras.length > 0 && (
              <div style={{ marginBottom: '22px' }}>
                <div
                  style={{
                    fontFamily: "'Outfit', sans-serif",
                    fontSize: '15px',
                    fontWeight: 700,
                    color: '#0F172A',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    marginBottom: '10px',
                  }}
                >
                  <span
                    style={{
                      display: 'inline-block',
                      width: '10px',
                      height: '10px',
                      backgroundColor: '#FACC15',
                      borderRadius: '2px',
                    }}
                  />
                  2. Serviços Complementares e Acabamentos
                </div>

                <table
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    fontSize: '12px',
                    border: '1px solid #E4E4E7',
                  }}
                >
                  <thead>
                    <tr style={{ backgroundColor: '#1E293B', color: '#FFFFFF' }}>
                      <th style={{ textAlign: 'left', padding: '8px 12px', fontWeight: 600 }}>Serviço</th>
                      <th style={{ textAlign: 'center', padding: '8px 10px', fontWeight: 600 }}>Qtd</th>
                      <th style={{ textAlign: 'right', padding: '8px 12px', fontWeight: 600 }}>Situação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {quote.extras.map((extra, idx) => (
                      <tr
                        key={extra.id}
                        style={{
                          backgroundColor: idx % 2 === 0 ? '#FFFFFF' : '#FAFAFA',
                          borderTop: '1px solid #E4E4E7',
                        }}
                      >
                        <td style={{ padding: '8px 12px', color: '#0F172A', fontWeight: 600 }}>
                          {extra.name}
                          <span style={{ marginLeft: '6px', fontSize: '10px', fontWeight: 500, color: '#71717A' }}>
                            ({extra.category})
                          </span>
                        </td>
                        <td
                          style={{
                            padding: '8px 10px',
                            textAlign: 'center',
                            fontFamily: 'Arial, Helvetica, sans-serif',
                            fontWeight: 700,
                            color: '#3F3F46',
                          }}
                        >
                          {extra.quantity} {extra.unit}
                        </td>
                        <td
                          style={{
                            padding: '8px 12px',
                            textAlign: 'right',
                            fontSize: '11px',
                            fontWeight: 600,
                            color: '#15803D',
                          }}
                        >
                          Incluso no valor final
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Section 3: Condições de Pagamento (À Vista vs Cartão) */}
            <div style={{ marginBottom: '20px' }}>
              <div
                style={{
                  fontFamily: "'Outfit', sans-serif",
                  fontSize: '15px',
                  fontWeight: 700,
                  color: '#0F172A',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  marginBottom: '10px',
                }}
              >
                <span
                  style={{
                    display: 'inline-block',
                    width: '10px',
                    height: '10px',
                    backgroundColor: '#FACC15',
                    borderRadius: '2px',
                  }}
                />
                {quote.extras.length > 0 ? '3.' : '2.'} Opções de Investimento e Pagamento
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '16px',
                }}
              >
                {/* Card 1: À Vista */}
                <div
                  style={{
                    backgroundColor: '#0F172A',
                    color: '#FFFFFF',
                    borderRadius: '10px',
                    padding: '18px 20px',
                    border: '2px solid #FACC15',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: '8px',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        letterSpacing: '0.07em',
                        color: '#FACC15',
                        textTransform: 'uppercase',
                      }}
                    >
                      Pagamento À Vista (PIX / Dinheiro)
                    </span>
                    {cashSavings > 0 && (
                      <span
                        style={{
                          fontFamily: 'Arial, Helvetica, sans-serif',
                          fontSize: '10px',
                          fontWeight: 700,
                          backgroundColor: '#FACC15',
                          color: '#0F172A',
                          padding: '2px 7px',
                          borderRadius: '4px',
                        }}
                      >
                        Economize {formatCurrency(cashSavings)}
                      </span>
                    )}
                  </div>
                  <div
                    style={{
                      fontFamily: 'Arial, Helvetica, sans-serif',
                      fontSize: '30px',
                      fontWeight: 800,
                      color: '#FFFFFF',
                      letterSpacing: '-0.02em',
                    }}
                  >
                    {formatCurrency(quote.grandTotalCash)}
                  </div>
                  <div
                    style={{
                      marginTop: '10px',
                      paddingTop: '10px',
                      borderTop: '1px solid #27272A',
                      fontSize: '11px',
                      color: '#D4D4D8',
                    }}
                  >
                    {quote.includeMaterials
                      ? 'Valor total final (mão de obra + materiais inclusos) via PIX ou dinheiro.'
                      : 'Valor final completo para pagamento via PIX ou dinheiro.'}
                  </div>
                </div>

                {/* Card 2: Cartão */}
                <div
                  style={{
                    backgroundColor: '#FAFAFA',
                    color: '#0F172A',
                    borderRadius: '10px',
                    padding: '18px 20px',
                    border: '2px solid #1E293B',
                  }}
                >
                  <div
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      letterSpacing: '0.07em',
                      color: '#52525B',
                      textTransform: 'uppercase',
                      marginBottom: '8px',
                    }}
                  >
                    Cartão de Crédito (Até {quote.installments}x)
                  </div>
                  <div
                    style={{
                      fontFamily: 'Arial, Helvetica, sans-serif',
                      fontSize: '30px',
                      fontWeight: 800,
                      color: '#0F172A',
                      letterSpacing: '-0.02em',
                    }}
                  >
                    {formatCurrency(quote.grandTotalCard)}
                  </div>
                  <div
                    style={{
                      marginTop: '4px',
                      fontFamily: 'Arial, Helvetica, sans-serif',
                      fontSize: '13px',
                      fontWeight: 700,
                      color: '#0F172A',
                      backgroundColor: '#FEF08A',
                      display: 'inline-block',
                      padding: '3px 9px',
                      borderRadius: '5px',
                    }}
                  >
                    ou {quote.installments}x de {formatCurrency(quote.installmentValue)}
                  </div>
                  <div
                    style={{
                      marginTop: '10px',
                      paddingTop: '10px',
                      borderTop: '1px solid #E4E4E7',
                      fontSize: '11px',
                      color: '#52525B',
                    }}
                  >
                    {quote.includeMaterials
                      ? 'Valor total final (mão de obra + materiais inclusos) no cartão.'
                      : 'Valor final completo parcelado no cartão de crédito.'}
                  </div>
                </div>
              </div>
            </div>

            {/* Section 4 (embaixo dos valores): Materiais de Pintura separados da mão de obra */}
            {quote.includeMaterials && (
              <div
                style={{
                  marginBottom: '20px',
                  border: '1px solid #E4E4E7',
                  borderRadius: '10px',
                  overflow: 'hidden',
                  backgroundColor: '#FFFFFF',
                }}
              >
                <div
                  style={{
                    backgroundColor: '#F4F4F5',
                    padding: '10px 16px',
                    borderBottom: '1px solid #E4E4E7',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                  }}
                >
                  <div
                    style={{
                      fontFamily: "'Outfit', sans-serif",
                      fontSize: '14px',
                      fontWeight: 700,
                      color: '#0F172A',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <span
                      style={{
                        display: 'inline-block',
                        width: '10px',
                        height: '10px',
                        backgroundColor: '#FACC15',
                        borderRadius: '2px',
                      }}
                    />
                    {quote.extras.length > 0 ? '4.' : '3.'} Materiais de Pintura e Separação de Valores
                  </div>
                  <span
                    style={{
                      fontFamily: 'Arial, Helvetica, sans-serif',
                      fontSize: '11px',
                      fontWeight: 700,
                      color: '#0F172A',
                      backgroundColor: '#FEF9C3',
                      border: '1px solid #FDE047',
                      padding: '2px 8px',
                      borderRadius: '5px',
                    }}
                  >
                    Materiais: {formatCurrency(materialsTotal)}
                  </span>
                </div>

                {/* Composição separada: Mão de Obra vs Materiais vs Total já somado */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr 1fr',
                    gap: '10px',
                    padding: '12px 16px',
                    backgroundColor: '#FAFAFA',
                    borderBottom: '1px solid #E4E4E7',
                  }}
                >
                  <div
                    style={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E4E4E7',
                      borderRadius: '6px',
                      padding: '8px 10px',
                    }}
                  >
                    <div style={{ fontSize: '10px', fontWeight: 700, color: '#71717A', textTransform: 'uppercase' }}>
                      Mão de Obra (Serviços)
                    </div>
                    <div
                      style={{
                        fontFamily: 'Arial, Helvetica, sans-serif',
                        fontSize: '13px',
                        fontWeight: 800,
                        color: '#0F172A',
                        marginTop: '3px',
                      }}
                    >
                      {formatCurrency(laborTotalCash)} <span style={{ fontSize: '10px', fontWeight: 600, color: '#52525B' }}>à vista</span>
                    </div>
                    <div
                      style={{
                        fontFamily: 'Arial, Helvetica, sans-serif',
                        fontSize: '11px',
                        fontWeight: 700,
                        color: '#52525B',
                      }}
                    >
                      {formatCurrency(laborTotalCard)} no cartão
                    </div>
                  </div>

                  <div
                    style={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E4E4E7',
                      borderRadius: '6px',
                      padding: '8px 10px',
                    }}
                  >
                    <div style={{ fontSize: '10px', fontWeight: 700, color: '#71717A', textTransform: 'uppercase' }}>
                      Materiais de Pintura
                    </div>
                    <div
                      style={{
                        fontFamily: 'Arial, Helvetica, sans-serif',
                        fontSize: '14px',
                        fontWeight: 800,
                        color: '#0F172A',
                        marginTop: '3px',
                      }}
                    >
                      {formatCurrency(materialsTotal)}
                    </div>
                    <div style={{ fontSize: '10px', color: '#52525B' }}>
                      {materialsList.length > 0
                        ? `${materialsList.length} item(ns) descrito(s)`
                        : 'Inclusos na proposta'}
                    </div>
                  </div>

                  <div
                    style={{
                      backgroundColor: '#0F172A',
                      border: '1px solid #FACC15',
                      borderRadius: '6px',
                      padding: '8px 10px',
                      color: '#FFFFFF',
                    }}
                  >
                    <div style={{ fontSize: '10px', fontWeight: 700, color: '#FACC15', textTransform: 'uppercase' }}>
                      Total Geral (Já Somado)
                    </div>
                    <div
                      style={{
                        fontFamily: 'Arial, Helvetica, sans-serif',
                        fontSize: '13px',
                        fontWeight: 800,
                        color: '#FFFFFF',
                        marginTop: '3px',
                      }}
                    >
                      {formatCurrency(quote.grandTotalCash)} <span style={{ fontSize: '10px', fontWeight: 600, color: '#D4D4D8' }}>à vista</span>
                    </div>
                    <div
                      style={{
                        fontFamily: 'Arial, Helvetica, sans-serif',
                        fontSize: '11px',
                        fontWeight: 700,
                        color: '#E4E4E7',
                      }}
                    >
                      {formatCurrency(quote.grandTotalCard)} no cartão
                    </div>
                  </div>
                </div>

                {/* Lista descritiva dos materiais */}
                <table
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    fontSize: '11.5px',
                  }}
                >
                  <thead>
                    <tr style={{ backgroundColor: '#1E293B', color: '#FFFFFF' }}>
                      <th style={{ textAlign: 'left', padding: '7px 14px', fontWeight: 600 }}>
                        Descrição do Material
                      </th>
                      <th style={{ textAlign: 'center', padding: '7px 10px', fontWeight: 600 }}>
                        Qtd
                      </th>
                      <th style={{ textAlign: 'right', padding: '7px 14px', fontWeight: 600 }}>
                        Valor
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {materialsList.length > 0 ? (
                      materialsList.map((mat, idx) => (
                        <tr
                          key={mat.id}
                          style={{
                            backgroundColor: idx % 2 === 0 ? '#FFFFFF' : '#FAFAFA',
                            borderTop: '1px solid #E4E4E7',
                          }}
                        >
                          <td style={{ padding: '7px 14px', fontWeight: 600, color: '#0F172A' }}>
                            {mat.name}
                          </td>
                          <td
                            style={{
                              padding: '7px 10px',
                              textAlign: 'center',
                              fontFamily: 'Arial, Helvetica, sans-serif',
                              fontWeight: 700,
                              color: '#3F3F46',
                            }}
                          >
                            {mat.quantity} {mat.unit}
                          </td>
                          <td
                            style={{
                              padding: '7px 14px',
                              textAlign: 'right',
                              fontFamily: 'Arial, Helvetica, sans-serif',
                              fontWeight: 700,
                              color: '#0F172A',
                            }}
                          >
                            {mat.total > 0 ? formatCurrency(mat.total) : 'Incluso'}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr style={{ backgroundColor: '#FFFFFF', borderTop: '1px solid #E4E4E7' }}>
                        <td style={{ padding: '8px 14px', fontWeight: 600, color: '#0F172A' }}>
                          Materiais de pintura inclusos no orçamento
                        </td>
                        <td
                          style={{
                            padding: '8px 10px',
                            textAlign: 'center',
                            fontFamily: 'Arial, Helvetica, sans-serif',
                            fontWeight: 700,
                            color: '#3F3F46',
                          }}
                        >
                          1 kit
                        </td>
                        <td
                          style={{
                            padding: '8px 14px',
                            textAlign: 'right',
                            fontFamily: 'Arial, Helvetica, sans-serif',
                            fontWeight: 700,
                            color: '#0F172A',
                          }}
                        >
                          {materialsTotal > 0 ? formatCurrency(materialsTotal) : 'Incluso'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* Materials & Observations */}
            <div
              style={{
                backgroundColor: '#FAFAFA',
                border: '1px solid #E4E4E7',
                borderRadius: '8px',
                padding: '12px 16px',
                fontSize: '11.5px',
                color: '#3F3F46',
                lineHeight: 1.55,
              }}
            >
              {!quote.includeMaterials && (
                <div style={{ marginBottom: quote.observations ? '6px' : '0' }}>
                  <strong style={{ color: '#0F172A' }}>Materiais:</strong> Orçamento referente exclusivamente à mão de obra especializada. Tintas e materiais ficam por conta do cliente.
                </div>
              )}
              {quote.observations && (
                <div>
                  <strong style={{ color: '#0F172A' }}>Observações e Condições:</strong>{' '}
                  <span style={{ whiteSpace: 'pre-line' }}>{quote.observations}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Signature & PIX */}
        <div
          style={{
            padding: '16px 36px 26px 36px',
            borderTop: '1px solid #E4E4E7',
            backgroundColor: '#FAFAFA',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              gap: '24px',
            }}
          >
            <div style={{ fontSize: '11px', color: '#52525B', maxWidth: '380px' }}>
              <div style={{ fontWeight: 700, color: '#0F172A', marginBottom: '2px' }}>
                {company.companyName || 'ALE Pinturas'} — Qualidade e Acabamento Profissional
              </div>
              {company.pixKey ? (
                <div>
                  Chave PIX para pagamento à vista:{' '}
                  <strong style={{ fontFamily: 'Arial, Helvetica, sans-serif', fontWeight: 700, color: '#0F172A' }}>
                    {company.pixKey}
                  </strong>
                </div>
              ) : (
                <div>Orçamento válido por {quote.validityDays} dias a partir da data de emissão.</div>
              )}
            </div>

            <div style={{ textAlign: 'center', minWidth: '220px' }}>
              <div
                style={{
                  borderTop: '1px solid #71717A',
                  paddingTop: '5px',
                  fontSize: '11px',
                  color: '#3F3F46',
                  fontWeight: 600,
                }}
              >
                {quote.clientName ? `De acordo: ${quote.clientName}` : 'Assinatura do Cliente'}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
);

QuoteA4Sheet.displayName = 'QuoteA4Sheet';
