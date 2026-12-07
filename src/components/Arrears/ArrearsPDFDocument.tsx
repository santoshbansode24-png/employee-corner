import React from 'react';
import { Document, Page, Text, View, StyleSheet, Font } from '@react-pdf/renderer';
import { getArrearsSummary } from '@/utils/arrearsCalculations';

// Register Nirmala font for crystal-clear English & Marathi Unicode rendering without glyph overlap
const isBrowser = typeof window !== 'undefined';
try {
    Font.register({
        family: 'Nirmala',
        fonts: [
            {
                src: isBrowser ? `${window.location.origin}/fonts/Nirmala.ttf` : require('path').resolve('public/fonts/Nirmala.ttf'),
                fontWeight: 'normal'
            },
            {
                src: isBrowser ? `${window.location.origin}/fonts/NirmalaB.ttf` : require('path').resolve('public/fonts/NirmalaB.ttf'),
                fontWeight: 'bold'
            }
        ]
    });
} catch (e) {
    console.warn('Font registration notice:', e);
}

// Stop React-PDF from breaking words and numbers with hyphens
Font.registerHyphenationCallback(word => [word]);

const styles = StyleSheet.create({
    page: { 
        paddingTop: 18, 
        paddingBottom: 24, 
        paddingLeft: 12, 
        paddingRight: 12, 
        backgroundColor: '#ffffff', 
        flexDirection: 'column', 
        fontFamily: 'Nirmala',
        fontSize: 11 
    },
    
    // Header
    headerContainer: { 
        marginBottom: 8, 
        textAlign: 'center' 
    },
    orderTitle: { 
        fontSize: 17, 
        fontWeight: 'bold', 
        color: '#1e3a8a', 
        textAlign: 'center', 
        marginBottom: 6 
    },

    // Employee & Statement Details Grid
    detailsBox: { 
        marginBottom: 8, 
        padding: 8, 
        borderWidth: 1.25, 
        borderColor: '#475569', 
        borderRadius: 4, 
        backgroundColor: '#f8fafc' 
    },
    detailsRow: { 
        flexDirection: 'row', 
        justifyContent: 'space-between', 
        marginBottom: 3 
    },
    detailCol: { 
        width: '49%' 
    },
    detailText: { 
        fontSize: 11, 
        color: '#334155' 
    },
    detailValue: { 
        fontSize: 11, 
        fontWeight: 'bold', 
        color: '#0f172a' 
    },

    // Table
    table: { 
        width: '100%', 
        borderStyle: 'solid', 
        borderWidth: 1.5, 
        borderColor: '#0f172a', 
        borderRightWidth: 0, 
        borderBottomWidth: 0 
    },
    tableRow: { 
        flexDirection: 'row', 
        width: '100%', 
        minHeight: 24 
    },
    tableRowAlt: { 
        flexDirection: 'row', 
        width: '100%', 
        minHeight: 24, 
        backgroundColor: '#f8fafc' 
    },
    
    // Header Cells
    headerGroupCell: { 
        borderStyle: 'solid', 
        borderColor: '#0f172a', 
        borderWidth: 1.25, 
        borderLeftWidth: 0, 
        borderTopWidth: 0, 
        justifyContent: 'center', 
        alignItems: 'center',
        paddingVertical: 4,
        paddingHorizontal: 2
    },
    headerGroupText: { 
        fontSize: 11, 
        fontWeight: 'bold', 
        textAlign: 'center' 
    },
    
    subHeaderCell: { 
        borderStyle: 'solid', 
        borderColor: '#0f172a', 
        borderWidth: 1.25, 
        borderLeftWidth: 0, 
        borderTopWidth: 0, 
        justifyContent: 'center', 
        alignItems: 'center',
        paddingVertical: 4,
        paddingHorizontal: 2,
        backgroundColor: '#f1f5f9'
    },
    subHeaderText: { 
        fontSize: 10, 
        fontWeight: 'bold', 
        textAlign: 'center',
        color: '#0f172a' 
    },

    // Data Cells
    cell: { 
        borderStyle: 'solid', 
        borderColor: '#0f172a', 
        borderWidth: 1.25, 
        borderLeftWidth: 0, 
        borderTopWidth: 0, 
        justifyContent: 'center',
        paddingVertical: 3.5,
        paddingHorizontal: 2.5
    },
    cellCenterText: { 
        fontSize: 11.5, 
        textAlign: 'center', 
        color: '#0f172a' 
    },
    cellNumberText: { 
        fontSize: 11.5, 
        textAlign: 'center', 
        color: '#0f172a' 
    },
    cellNumberBold: { 
        fontSize: 11.5, 
        fontWeight: 'bold', 
        textAlign: 'center', 
        color: '#0f172a' 
    },
    cellNetPayableText: { 
        fontSize: 11.5, 
        fontWeight: 'bold', 
        textAlign: 'center', 
        color: '#047857' 
    },

    // Total Row
    totalRow: { 
        flexDirection: 'row', 
        width: '100%', 
        minHeight: 26, 
        backgroundColor: '#e2e8f0', 
        borderTopWidth: 2, 
        borderTopColor: '#0f172a' 
    },
    totalCell: { 
        borderStyle: 'solid', 
        borderColor: '#0f172a', 
        borderWidth: 1.25, 
        borderLeftWidth: 0, 
        borderTopWidth: 0, 
        justifyContent: 'center',
        paddingVertical: 4,
        paddingHorizontal: 1
    },
    totalTextCenter: { 
        fontSize: 11.5, 
        fontWeight: 'bold', 
        textAlign: 'center', 
        color: '#0f172a' 
    },
    totalTextNumber: { 
        fontSize: 11, 
        fontWeight: 'bold', 
        textAlign: 'center', 
        color: '#0f172a' 
    },
    totalTextNet: { 
        fontSize: 11.5, 
        fontWeight: 'bold', 
        textAlign: 'center', 
        color: '#065f46' 
    },

    // Summary Box
    summaryBox: { 
        marginTop: 10, 
        padding: 9, 
        borderWidth: 1.5, 
        borderColor: '#cbd5e1', 
        borderRadius: 5, 
        backgroundColor: '#f8fafc', 
        flexDirection: 'row', 
        justifyContent: 'space-between', 
        alignItems: 'center' 
    },
    summaryItem: { 
        flexDirection: 'column',
        alignItems: 'center'
    },
    summaryLabel: { 
        fontSize: 10, 
        color: '#475569', 
        fontWeight: 'bold',
        marginBottom: 2
    },
    summaryValue: { 
        fontSize: 12, 
        fontWeight: 'bold', 
        color: '#0f172a' 
    },
    summaryHighlightLabel: { 
        fontSize: 10.5, 
        color: '#065f46', 
        fontWeight: 'bold',
        marginBottom: 2
    },
    summaryHighlightValue: { 
        fontSize: 14.5, 
        fontWeight: 'bold', 
        color: '#047857' 
    },

    pageNumber: { 
        position: 'absolute', 
        fontSize: 9, 
        bottom: 10, 
        left: 0, 
        right: 0, 
        textAlign: 'center', 
        color: '#64748b' 
    }
});

interface PDFProps {
    basicInfo: any;
    customColumns: any[];
    results: any[];
    toggles?: {
        includeTA?: boolean;
        includeHRA?: boolean;
        includeDA?: boolean;
        drawnIs6thPay?: boolean;
    };
}

const formatRupees = (val: number) => {
    if (val === undefined || val === null || isNaN(val)) return '0';
    return val.toLocaleString('en-IN');
};

const formatDateDMY = (dateStr: string) => {
    if (!dateStr) return '-';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
        return `${parts[2].padStart(2, '0')}/${parts[1].padStart(2, '0')}/${parts[0]}`;
    }
    if (parts.length === 2) {
        return `${parts[1].padStart(2, '0')}/${parts[0]}`;
    }
    return dateStr;
};

const ArrearsPDFDocument: React.FC<PDFProps> = ({ basicInfo, customColumns = [], results = [], toggles }) => {
    const summary = getArrearsSummary(results, customColumns);
    const isNps = basicInfo.category === 'NPS';
    const isDue6thCPC = basicInfo.payCommission === '6th';
    const isDrawn6thCPC = isDue6thCPC || Boolean(toggles?.drawnIs6thPay);
    const includeTA = toggles?.includeTA !== false;
    const includeHRA = toggles?.includeHRA !== false;
    const includeDA = toggles?.includeDA !== false;

    // Proportional, balanced column width calculations (room for 7-digit totals without shrinking font)
    const wSr = 2.1;
    const wMonth = 5.8;
    const wPay = 4.9;
    const wGp = 4.0;
    const wTotalBasic = 4.9;
    const wDa = includeDA ? 4.9 : 0;
    const wHra = includeHRA ? 4.5 : 0;
    const wTa = includeTA ? 4.1 : 0;
    const wCustom = 4.6;
    const wTotal = 5.0;
    const wNps14 = isNps ? 4.5 : 0;
    const wTotalAmount = 5.2;
    const wGrossAmount = 5.1;
    const wDcps = isNps ? 4.6 : 0;
    const wNet = 5.2;

    const baseWeight = wPay + wDa + wHra + wTa + (customColumns.length * wCustom) + wTotal;
    const dueWeight = baseWeight + (isDue6thCPC ? (wGp + wTotalBasic) : 0);
    const drawnWeight = baseWeight + (isDrawn6thCPC ? (wGp + wTotalBasic) : 0);
    const diffWeight = wPay + (isDue6thCPC ? wGp : 0) + wDa + wHra + wTa + (customColumns.length * wCustom) + wNps14 + wTotalAmount + wGrossAmount;
    const totalWeight = wSr + wMonth + dueWeight + drawnWeight + diffWeight + wDcps + wNet;
    const scale = 100 / totalWeight;

    const srWidth = wSr * scale;
    const monthWidth = wMonth * scale;
    const colPay = wPay * scale;
    const colGp = wGp * scale;
    const colTotalBasic = wTotalBasic * scale;
    const colDa = includeDA ? (wDa * scale) : 0;
    const colHra = includeHRA ? (wHra * scale) : 0;
    const colTa = includeTA ? (wTa * scale) : 0;
    const colCustom = wCustom * scale;
    const colDueDrawnTotal = wTotal * scale;
    const colNps14 = isNps ? (wNps14 * scale) : 0;
    const colTotalAmount = wTotalAmount * scale;
    const colGrossAmount = wGrossAmount * scale;
    const dcpsWidth = isNps ? (wDcps * scale) : 0;

    const baseGroupWidth = colPay + colDa + colHra + colTa + (customColumns.length * colCustom) + colDueDrawnTotal;
    const dueGroupWidth = baseGroupWidth + (isDue6thCPC ? (colGp + colTotalBasic) : 0);
    const drawnGroupWidth = baseGroupWidth + (isDrawn6thCPC ? (colGp + colTotalBasic) : 0);
    const diffGroupWidth = colPay + (isDue6thCPC ? colGp : 0) + colDa + colHra + colTa + (customColumns.length * colCustom) + colNps14 + colTotalAmount + colGrossAmount;

    // Net Payable cleanly takes the remaining exact fraction to guarantee 100.00% total width
    const netWidth = 100 - (srWidth + monthWidth + dueGroupWidth + drawnGroupWidth + diffGroupWidth + dcpsWidth);

    const pw = (val: number) => `${val.toFixed(2)}%`;

    const renderHeader = () => (
        <View style={styles.headerContainer} fixed>
            <Text style={styles.orderTitle}>
                {basicInfo.orderNo || 'GOVERNMENT OF MAHARASHTRA • FINANCE DEPARTMENT'}
            </Text>

            <View style={styles.detailsBox}>
                <View style={styles.detailsRow}>
                    <View style={styles.detailCol}>
                        <Text style={styles.detailText}>
                            Employee Name: <Text style={styles.detailValue}>{basicInfo.empName || '-'}</Text>
                        </Text>
                    </View>
                    <View style={styles.detailCol}>
                        <Text style={styles.detailText}>
                            Designation: <Text style={styles.detailValue}>{basicInfo.designation || '-'}</Text>
                        </Text>
                    </View>
                </View>
                <View style={styles.detailsRow}>
                    <View style={styles.detailCol}>
                        <Text style={styles.detailText}>
                            Arrears Period: <Text style={styles.detailValue}>{formatDateDMY(basicInfo.fromMonth)} to {formatDateDMY(basicInfo.toMonth)}</Text>
                        </Text>
                    </View>
                    <View style={styles.detailCol}>
                        <Text style={styles.detailText}>
                            Pension Scheme: <Text style={styles.detailValue}>{basicInfo.category || 'NPS'} (City: {basicInfo.cityCategory || 'Z'})</Text>
                        </Text>
                    </View>
                </View>
            </View>
        </View>
    );

    const renderTable = () => (
        <View style={styles.table}>
            
            {/* TIER 1: GROUP HEADINGS */}
            <View style={styles.tableRow} fixed>
                <View style={[styles.headerGroupCell, { width: pw(srWidth), backgroundColor: '#e2e8f0' }]}>
                    <Text style={styles.headerGroupText}>SR</Text>
                </View>
                <View style={[styles.headerGroupCell, { width: pw(monthWidth), backgroundColor: '#e2e8f0' }]}>
                    <Text style={styles.headerGroupText}>MONTH</Text>
                </View>

                {/* Due Group */}
                <View style={[styles.headerGroupCell, { width: pw(dueGroupWidth), backgroundColor: '#d1fae5' }]}>
                    <Text style={[styles.headerGroupText, { color: '#065f46' }]}>DUE AMOUNT (देय रक्कम)</Text>
                </View>

                {/* Drawn Group */}
                <View style={[styles.headerGroupCell, { width: pw(drawnGroupWidth), backgroundColor: '#ffedd5' }]}>
                    <Text style={[styles.headerGroupText, { color: '#9a3412' }]}>
                        DRAWN AMOUNT {!isDue6thCPC && isDrawn6thCPC ? '(6th Pay)' : ''} (आहरित रक्कम)
                    </Text>
                </View>

                {/* Difference Group */}
                <View style={[styles.headerGroupCell, { width: pw(diffGroupWidth), backgroundColor: '#e0e7ff' }]}>
                    <Text style={[styles.headerGroupText, { color: '#312e81' }]}>DIFFERENCE (फरक)</Text>
                </View>

                {/* DCPS 10% */}
                {isNps && (
                    <View style={[styles.headerGroupCell, { width: pw(dcpsWidth), backgroundColor: '#ffffff' }]}>
                        <Text style={[styles.headerGroupText, { color: '#1e293b', fontSize: 10 }]}>NPS 10%</Text>
                    </View>
                )}

                {/* Net Payable */}
                <View style={[styles.headerGroupCell, { width: pw(netWidth), backgroundColor: '#dcfce7' }]}>
                    <Text style={[styles.headerGroupText, { color: '#14532d', fontSize: 10 }]}>NET PAYABLE</Text>
                </View>
            </View>

            {/* TIER 2: SUB-COLUMNS */}
            <View style={styles.tableRow} fixed>
                <View style={[styles.subHeaderCell, { width: pw(srWidth) }]}><Text style={styles.subHeaderText}>क्र.</Text></View>
                <View style={[styles.subHeaderCell, { width: pw(monthWidth) }]}><Text style={styles.subHeaderText}>महिना</Text></View>
                
                {/* Due Sub Cols */}
                <View style={[styles.subHeaderCell, { width: pw(colPay) }]}><Text style={styles.subHeaderText}>Pay</Text></View>
                {isDue6thCPC && (
                    <>
                        <View style={[styles.subHeaderCell, { width: pw(colGp) }]}><Text style={styles.subHeaderText}>G.P</Text></View>
                        <View style={[styles.subHeaderCell, { width: pw(colTotalBasic), backgroundColor: '#f0fdf4' }]}><Text style={styles.subHeaderText}>Total Basic</Text></View>
                    </>
                )}
                {includeDA && <View style={[styles.subHeaderCell, { width: pw(colDa) }]}><Text style={styles.subHeaderText}>DA</Text></View>}
                {includeHRA && <View style={[styles.subHeaderCell, { width: pw(colHra) }]}><Text style={styles.subHeaderText}>HRA</Text></View>}
                {includeTA && <View style={[styles.subHeaderCell, { width: pw(colTa) }]}><Text style={styles.subHeaderText}>TA</Text></View>}
                {customColumns.map(c => (
                    <View key={`due-h-${c.id}`} style={[styles.subHeaderCell, { width: pw(colCustom) }]}>
                        <Text style={styles.subHeaderText}>{c.label.toUpperCase()}</Text>
                    </View>
                ))}
                <View style={[styles.subHeaderCell, { width: pw(colDueDrawnTotal), backgroundColor: '#a7f3d0' }]}>
                    <Text style={[styles.subHeaderText, { color: '#065f46' }]}>Total</Text>
                </View>
                
                {/* Drawn Sub Cols */}
                <View style={[styles.subHeaderCell, { width: pw(colPay) }]}><Text style={styles.subHeaderText}>Pay</Text></View>
                {isDrawn6thCPC && (
                    <>
                        <View style={[styles.subHeaderCell, { width: pw(colGp) }]}><Text style={styles.subHeaderText}>G.P</Text></View>
                        <View style={[styles.subHeaderCell, { width: pw(colTotalBasic), backgroundColor: '#fff7ed' }]}><Text style={styles.subHeaderText}>Total Basic</Text></View>
                    </>
                )}
                {includeDA && <View style={[styles.subHeaderCell, { width: pw(colDa) }]}><Text style={styles.subHeaderText}>DA</Text></View>}
                {includeHRA && <View style={[styles.subHeaderCell, { width: pw(colHra) }]}><Text style={styles.subHeaderText}>HRA</Text></View>}
                {includeTA && <View style={[styles.subHeaderCell, { width: pw(colTa) }]}><Text style={styles.subHeaderText}>TA</Text></View>}
                {customColumns.map(c => (
                    <View key={`drawn-h-${c.id}`} style={[styles.subHeaderCell, { width: pw(colCustom) }]}>
                        <Text style={styles.subHeaderText}>{c.label.toUpperCase()}</Text>
                    </View>
                ))}
                <View style={[styles.subHeaderCell, { width: pw(colDueDrawnTotal), backgroundColor: '#fed7aa' }]}>
                    <Text style={[styles.subHeaderText, { color: '#9a3412' }]}>Total</Text>
                </View>
                
                {/* Difference Sub Cols */}
                <View style={[styles.subHeaderCell, { width: pw(colPay) }]}><Text style={styles.subHeaderText}>PAY</Text></View>
                {isDue6thCPC && <View style={[styles.subHeaderCell, { width: pw(colGp) }]}><Text style={styles.subHeaderText}>G.P</Text></View>}
                {includeDA && <View style={[styles.subHeaderCell, { width: pw(colDa) }]}><Text style={styles.subHeaderText}>DA</Text></View>}
                {includeHRA && <View style={[styles.subHeaderCell, { width: pw(colHra) }]}><Text style={styles.subHeaderText}>HRA</Text></View>}
                {includeTA && <View style={[styles.subHeaderCell, { width: pw(colTa) }]}><Text style={styles.subHeaderText}>TA</Text></View>}
                {customColumns.map(c => (
                    <View key={`diff-h-${c.id}`} style={[styles.subHeaderCell, { width: pw(colCustom) }]}>
                        <Text style={styles.subHeaderText}>{c.label.toUpperCase()}</Text>
                    </View>
                ))}
                {isNps && (
                    <View style={[styles.subHeaderCell, { width: pw(colNps14), backgroundColor: '#f0fdf4' }]}>
                        <Text style={[styles.subHeaderText, { color: '#0f172a' }]}>NPS 14%</Text>
                    </View>
                )}
                <View style={[styles.subHeaderCell, { width: pw(colTotalAmount), backgroundColor: '#fed7aa' }]}>
                    <Text style={[styles.subHeaderText, { color: '#7c2d12', fontWeight: 'bold', fontSize: 9 }]}>TOTAL AMOUNT</Text>
                </View>
                <View style={[styles.subHeaderCell, { width: pw(colGrossAmount), backgroundColor: '#dcfce7' }]}>
                    <Text style={[styles.subHeaderText, { color: '#064e3b', fontWeight: 'bold', fontSize: 9 }]}>GROSS AMOUNT</Text>
                </View>
                
                {/* DCPS & Net Payable Sub Headers */}
                {isNps && (
                    <View style={[styles.subHeaderCell, { width: pw(dcpsWidth), backgroundColor: '#ffffff' }]}>
                        <Text style={[styles.subHeaderText, { color: '#1e293b', fontSize: 9 }]}>NPS 10%</Text>
                    </View>
                )}
                <View style={[styles.subHeaderCell, { width: pw(netWidth), backgroundColor: '#dcfce7' }]}>
                    <Text style={[styles.subHeaderText, { color: '#14532d', fontSize: 9 }]}>NET PAYABLE</Text>
                </View>
            </View>

            {/* DATA ROWS */}
            {results.map((row, i) => {
                const isAlt = i % 2 === 1;
                return (
                    <View style={isAlt ? styles.tableRowAlt : styles.tableRow} key={i} wrap={false}>
                        <View style={[styles.cell, { width: pw(srWidth) }]}>
                            <Text style={styles.cellCenterText}>{i + 1}</Text>
                        </View>
                        <View style={[styles.cell, { width: pw(monthWidth) }]}>
                            {row.isSplitPeriod ? (
                                <View style={{ alignItems: 'center', justifyContent: 'center' }}>
                                    <Text style={[styles.cellCenterText, { fontSize: 8.5, lineHeight: 1.15, fontWeight: 'bold' }]}>
                                        {row.startDateDMY}
                                    </Text>
                                    <Text style={[styles.cellCenterText, { fontSize: 7.5, color: '#475569', lineHeight: 1.05 }]}>
                                        to
                                    </Text>
                                    <Text style={[styles.cellCenterText, { fontSize: 8.5, lineHeight: 1.15, fontWeight: 'bold' }]}>
                                        {row.endDateDMY}
                                    </Text>
                                    <Text style={[styles.cellCenterText, { fontSize: 7.5, color: '#1e40af', lineHeight: 1.05 }]}>
                                        ({row.days}d)
                                    </Text>
                                    {row.isIncrementMonth && (
                                        <Text style={[styles.cellCenterText, { fontSize: 7.5, color: '#b45309', fontWeight: 'bold' }]}>
                                            INC
                                        </Text>
                                    )}
                                </View>
                            ) : (
                                <View style={{ alignItems: 'center', justifyContent: 'center' }}>
                                    <Text style={styles.cellCenterText}>
                                        {row.periodLabel || (row.label ? row.label.replace(' (INC)', '') : '')}
                                    </Text>
                                    {row.isIncrementMonth && (
                                        <Text style={[styles.cellCenterText, { fontSize: 8, color: '#b45309', fontWeight: 'bold' }]}>
                                            INC
                                        </Text>
                                    )}
                                </View>
                            )}
                        </View>
                        
                        {/* Due Data */}
                        <View style={[styles.cell, { width: pw(colPay) }]}>
                            <Text style={styles.cellNumberText}>{formatRupees(row.due.pay)}</Text>
                        </View>
                        {isDue6thCPC && (
                            <>
                                <View style={[styles.cell, { width: pw(colGp) }]}>
                                    <Text style={styles.cellNumberText}>{formatRupees(row.due.gradePay || 0)}</Text>
                                </View>
                                <View style={[styles.cell, { width: pw(colTotalBasic), backgroundColor: '#f0fdf4' }]}>
                                    <Text style={styles.cellNumberBold}>{formatRupees(row.due.totalBasic ?? ((row.due.pay || 0) + (row.due.gradePay || 0)))}</Text>
                                </View>
                            </>
                        )}
                        {includeDA && (
                            <View style={[styles.cell, { width: pw(colDa) }]}>
                                <Text style={styles.cellNumberText}>{formatRupees(row.due.da)}</Text>
                            </View>
                        )}
                        {includeHRA && (
                            <View style={[styles.cell, { width: pw(colHra) }]}>
                                <Text style={styles.cellNumberText}>{formatRupees(row.due.hra)}</Text>
                            </View>
                        )}
                        {includeTA && (
                            <View style={[styles.cell, { width: pw(colTa) }]}>
                                <Text style={styles.cellNumberText}>{formatRupees(row.due.ta)}</Text>
                            </View>
                        )}
                        {customColumns.map(c => (
                            <View key={`due-${c.id}-${i}`} style={[styles.cell, { width: pw(colCustom) }]}>
                                <Text style={styles.cellNumberText}>{formatRupees(row.due.custom?.[c.id] || 0)}</Text>
                            </View>
                        ))}
                        <View style={[styles.cell, { width: pw(colDueDrawnTotal), backgroundColor: '#f0fdf4' }]}>
                            <Text style={styles.cellNumberBold}>{formatRupees(row.due.total)}</Text>
                        </View>
                        
                        {/* Drawn Data */}
                        <View style={[styles.cell, { width: pw(colPay) }]}>
                            <Text style={styles.cellNumberText}>{formatRupees(row.drawn.pay)}</Text>
                        </View>
                        {isDrawn6thCPC && (
                            <>
                                <View style={[styles.cell, { width: pw(colGp) }]}>
                                    <Text style={styles.cellNumberText}>{formatRupees(row.drawn.gradePay || 0)}</Text>
                                </View>
                                <View style={[styles.cell, { width: pw(colTotalBasic), backgroundColor: '#fff7ed' }]}>
                                    <Text style={styles.cellNumberBold}>{formatRupees(row.drawn.totalBasic ?? ((row.drawn.pay || 0) + (row.drawn.gradePay || 0)))}</Text>
                                </View>
                            </>
                        )}
                        {includeDA && (
                            <View style={[styles.cell, { width: pw(colDa) }]}>
                                <Text style={styles.cellNumberText}>{formatRupees(row.drawn.da)}</Text>
                            </View>
                        )}
                        {includeHRA && (
                            <View style={[styles.cell, { width: pw(colHra) }]}>
                                <Text style={styles.cellNumberText}>{formatRupees(row.drawn.hra)}</Text>
                            </View>
                        )}
                        {includeTA && (
                            <View style={[styles.cell, { width: pw(colTa) }]}>
                                <Text style={styles.cellNumberText}>{formatRupees(row.drawn.ta)}</Text>
                            </View>
                        )}
                        {customColumns.map(c => (
                            <View key={`drawn-${c.id}-${i}`} style={[styles.cell, { width: pw(colCustom) }]}>
                                <Text style={styles.cellNumberText}>{formatRupees(row.drawn.custom?.[c.id] || 0)}</Text>
                            </View>
                        ))}
                        <View style={[styles.cell, { width: pw(colDueDrawnTotal), backgroundColor: '#fff7ed' }]}>
                            <Text style={styles.cellNumberBold}>{formatRupees(row.drawn.total)}</Text>
                        </View>
                        
                        {/* Difference Data */}
                        <View style={[styles.cell, { width: pw(colPay) }]}>
                            <Text style={styles.cellNumberText}>{formatRupees(row.diff.pay)}</Text>
                        </View>
                        {isDue6thCPC && (
                            <View style={[styles.cell, { width: pw(colGp) }]}>
                                <Text style={styles.cellNumberText}>{formatRupees(row.diff.gradePay || 0)}</Text>
                            </View>
                        )}
                        {includeDA && (
                            <View style={[styles.cell, { width: pw(colDa) }]}>
                                <Text style={styles.cellNumberText}>{formatRupees(row.diff.da)}</Text>
                            </View>
                        )}
                        {includeHRA && (
                            <View style={[styles.cell, { width: pw(colHra) }]}>
                                <Text style={styles.cellNumberText}>{formatRupees(row.diff.hra)}</Text>
                            </View>
                        )}
                        {includeTA && (
                            <View style={[styles.cell, { width: pw(colTa) }]}>
                                <Text style={styles.cellNumberText}>{formatRupees(row.diff.ta)}</Text>
                            </View>
                        )}
                        {customColumns.map(c => (
                            <View key={`diff-${c.id}-${i}`} style={[styles.cell, { width: pw(colCustom) }]}>
                                <Text style={styles.cellNumberText}>{formatRupees(row.diff.custom?.[c.id] || 0)}</Text>
                            </View>
                        ))}
                        {isNps && (
                            <View style={[styles.cell, { width: pw(colNps14) }]}>
                                <Text style={styles.cellNumberText}>{formatRupees(row.nps14)}</Text>
                            </View>
                        )}
                        <View style={[styles.cell, { width: pw(colTotalAmount), backgroundColor: '#fed7aa' }]}>
                            <Text style={[styles.cellNumberBold, { color: '#0f172a' }]}>{formatRupees(row.totalAmount)}</Text>
                        </View>
                        <View style={[styles.cell, { width: pw(colGrossAmount), backgroundColor: '#f8fafc' }]}>
                            <Text style={styles.cellNumberBold}>{formatRupees(row.grossAmount)}</Text>
                        </View>
                        
                        {/* DCPS & Net Payable Data */}
                        {isNps && (
                            <View style={[styles.cell, { width: pw(dcpsWidth) }]}>
                                <Text style={styles.cellNumberText}>{formatRupees(row.dcps)}</Text>
                            </View>
                        )}
                        <View style={[styles.cell, { width: pw(netWidth), backgroundColor: '#f0fdf4' }]}>
                            <Text style={styles.cellNetPayableText}>{formatRupees(row.finalAmount)}</Text>
                        </View>
                    </View>
                );
            })}

            {/* TOTAL ROW */}
            <View style={styles.totalRow} wrap={false}>
                <View style={[styles.totalCell, { width: pw(srWidth + monthWidth) }]}>
                    <Text style={styles.totalTextCenter}>TOTAL (एकूण)</Text>
                </View>
                
                {/* Due Totals */}
                <View style={[styles.totalCell, { width: pw(colPay) }]}>
                    <Text style={styles.totalTextNumber}>{formatRupees(summary.totalDuePay)}</Text>
                </View>
                {isDue6thCPC && (
                    <>
                        <View style={[styles.totalCell, { width: pw(colGp) }]}>
                            <Text style={styles.totalTextNumber}>{formatRupees(summary.totalDueGP || 0)}</Text>
                        </View>
                        <View style={[styles.totalCell, { width: pw(colTotalBasic), backgroundColor: '#dcfce7' }]}>
                            <Text style={styles.totalTextNumber}>{formatRupees(summary.totalDueTotalBasic ?? (summary.totalDuePay + (summary.totalDueGP || 0)))}</Text>
                        </View>
                    </>
                )}
                {includeDA && (
                    <View style={[styles.totalCell, { width: pw(colDa) }]}>
                        <Text style={styles.totalTextNumber}>{formatRupees(summary.totalDueDA)}</Text>
                    </View>
                )}
                {includeHRA && (
                    <View style={[styles.totalCell, { width: pw(colHra) }]}>
                        <Text style={styles.totalTextNumber}>{formatRupees(summary.totalDueHRA)}</Text>
                    </View>
                )}
                {includeTA && (
                    <View style={[styles.totalCell, { width: pw(colTa) }]}>
                        <Text style={styles.totalTextNumber}>{formatRupees(summary.totalDueTA)}</Text>
                    </View>
                )}
                {customColumns.map(c => (
                    <View key={`due-tot-${c.id}`} style={[styles.totalCell, { width: pw(colCustom) }]}>
                        <Text style={styles.totalTextNumber}>{formatRupees(summary.totalDueCustom[c.id] || 0)}</Text>
                    </View>
                ))}
                <View style={[styles.totalCell, { width: pw(colDueDrawnTotal), backgroundColor: '#a7f3d0' }]}>
                    <Text style={[styles.totalTextNumber, { color: '#065f46' }]}>{formatRupees(summary.totalDue)}</Text>
                </View>
                
                {/* Drawn Totals */}
                <View style={[styles.totalCell, { width: pw(colPay) }]}>
                    <Text style={styles.totalTextNumber}>{formatRupees(summary.totalDrawnPay)}</Text>
                </View>
                {isDrawn6thCPC && (
                    <>
                        <View style={[styles.totalCell, { width: pw(colGp) }]}>
                            <Text style={styles.totalTextNumber}>{formatRupees(summary.totalDrawnGP || 0)}</Text>
                        </View>
                        <View style={[styles.totalCell, { width: pw(colTotalBasic), backgroundColor: '#ffedd5' }]}>
                            <Text style={styles.totalTextNumber}>{formatRupees(summary.totalDrawnTotalBasic ?? (summary.totalDrawnPay + (summary.totalDrawnGP || 0)))}</Text>
                        </View>
                    </>
                )}
                {includeDA && (
                    <View style={[styles.totalCell, { width: pw(colDa) }]}>
                        <Text style={styles.totalTextNumber}>{formatRupees(summary.totalDrawnDA)}</Text>
                    </View>
                )}
                {includeHRA && (
                    <View style={[styles.totalCell, { width: pw(colHra) }]}>
                        <Text style={styles.totalTextNumber}>{formatRupees(summary.totalDrawnHRA)}</Text>
                    </View>
                )}
                {includeTA && (
                    <View style={[styles.totalCell, { width: pw(colTa) }]}>
                        <Text style={styles.totalTextNumber}>{formatRupees(summary.totalDrawnTA)}</Text>
                    </View>
                )}
                {customColumns.map(c => (
                    <View key={`drawn-tot-${c.id}`} style={[styles.totalCell, { width: pw(colCustom) }]}>
                        <Text style={styles.totalTextNumber}>{formatRupees(summary.totalDrawnCustom[c.id] || 0)}</Text>
                    </View>
                ))}
                <View style={[styles.totalCell, { width: pw(colDueDrawnTotal), backgroundColor: '#fed7aa' }]}>
                    <Text style={[styles.totalTextNumber, { color: '#9a3412' }]}>{formatRupees(summary.totalDrawn)}</Text>
                </View>
                
                {/* Diff Totals with screenshot colors */}
                <View style={[styles.totalCell, { width: pw(colPay), backgroundColor: '#86efac' }]}>
                    <Text style={styles.totalTextNumber}>{formatRupees(summary.totalDiffPay)}</Text>
                </View>
                {isDue6thCPC && (
                    <View style={[styles.totalCell, { width: pw(colGp), backgroundColor: '#86efac' }]}>
                        <Text style={styles.totalTextNumber}>{formatRupees(summary.totalDiffGP || 0)}</Text>
                    </View>
                )}
                {includeDA && (
                    <View style={[styles.totalCell, { width: pw(colDa), backgroundColor: '#86efac' }]}>
                        <Text style={styles.totalTextNumber}>{formatRupees(summary.totalDiffDA)}</Text>
                    </View>
                )}
                {includeHRA && (
                    <View style={[styles.totalCell, { width: pw(colHra), backgroundColor: '#86efac' }]}>
                        <Text style={styles.totalTextNumber}>{formatRupees(summary.totalDiffHRA)}</Text>
                    </View>
                )}
                {includeTA && (
                    <View style={[styles.totalCell, { width: pw(colTa), backgroundColor: '#86efac' }]}>
                        <Text style={styles.totalTextNumber}>{formatRupees(summary.totalDiffTA)}</Text>
                    </View>
                )}
                {customColumns.map(c => (
                    <View key={`diff-tot-${c.id}`} style={[styles.totalCell, { width: pw(colCustom), backgroundColor: '#86efac' }]}>
                        <Text style={styles.totalTextNumber}>{formatRupees(summary.totalDiffCustom[c.id] || 0)}</Text>
                    </View>
                ))}
                {isNps && (
                    <View style={[styles.totalCell, { width: pw(colNps14), backgroundColor: '#86efac' }]}>
                        <Text style={styles.totalTextNumber}>{formatRupees(summary.totalNPS14)}</Text>
                    </View>
                )}
                <View style={[styles.totalCell, { width: pw(colTotalAmount), backgroundColor: '#fed7aa' }]}>
                    <Text style={[styles.totalTextNumber, { color: '#0f172a' }]}>{formatRupees(summary.totalTotalAmount)}</Text>
                </View>
                <View style={[styles.totalCell, { width: pw(colGrossAmount), backgroundColor: '#f472b6' }]}>
                    <Text style={[styles.totalTextNumber, { color: '#0f172a' }]}>{formatRupees(summary.totalGrossAmount || summary.totalDiff)}</Text>
                </View>
                
                {/* DCPS & Net Totals */}
                {isNps && (
                    <View style={[styles.totalCell, { width: pw(dcpsWidth), backgroundColor: '#fef08a' }]}>
                        <Text style={[styles.totalTextNumber, { color: '#dc2626' }]}>{formatRupees(summary.totalDCPS)}</Text>
                    </View>
                )}
                <View style={[styles.totalCell, { width: pw(netWidth), backgroundColor: '#fed7aa' }]}>
                    <Text style={[styles.totalTextNet, { color: '#0f172a' }]}>{formatRupees(summary.netPayable)}</Text>
                </View>
            </View>
        </View>
    );

    return (
        <Document>
            <Page size="A3" orientation="landscape" style={styles.page}>
                {renderHeader()}
                {renderTable()}
                
                {/* Summary & Net Payable Box */}
                <View style={styles.summaryBox} wrap={false}>
                    <View style={styles.summaryItem}>
                        <Text style={styles.summaryLabel}>Total Due (एकूण देय)</Text>
                        <Text style={styles.summaryValue}>₹{formatRupees(summary.totalDue)}</Text>
                    </View>
                    <View style={styles.summaryItem}>
                        <Text style={styles.summaryLabel}>Total Drawn (एकूण आहरित)</Text>
                        <Text style={styles.summaryValue}>₹{formatRupees(summary.totalDrawn)}</Text>
                    </View>
                    <View style={styles.summaryItem}>
                        <Text style={styles.summaryLabel}>Total Amount (फरक + 14% NPS)</Text>
                        <Text style={[styles.summaryValue, { color: '#c2410c' }]}>₹{formatRupees(summary.totalTotalAmount)}</Text>
                    </View>
                    <View style={styles.summaryItem}>
                        <Text style={styles.summaryLabel}>Gross Diff (एकूण फरक)</Text>
                        <Text style={[styles.summaryValue, { color: '#312e81' }]}>₹{formatRupees(summary.totalGrossAmount || summary.totalDiff)}</Text>
                    </View>
                    {isNps ? (
                        <>
                            <View style={styles.summaryItem}>
                                <Text style={styles.summaryLabel}>DCPS 10% (कपात)</Text>
                                <Text style={[styles.summaryValue, { color: '#92400e' }]}>₹{formatRupees(summary.totalDCPS)}</Text>
                            </View>
                            <View style={styles.summaryItem}>
                                <Text style={styles.summaryLabel}>Govt NPS 14% Share</Text>
                                <Text style={styles.summaryValue}>₹{formatRupees(summary.totalNPS14)}</Text>
                            </View>
                        </>
                    ) : (
                        <View style={styles.summaryItem}>
                            <Text style={styles.summaryLabel}>Pension Scheme</Text>
                            <Text style={styles.summaryValue}>GPF (No DCPS)</Text>
                        </View>
                    )}
                    <View style={styles.summaryItem}>
                        <Text style={styles.summaryHighlightLabel}>NET PAYABLE (निव्वळ देय)</Text>
                        <Text style={styles.summaryHighlightValue}>₹{formatRupees(summary.netPayable)}</Text>
                    </View>
                </View>

                <Text 
                    style={styles.pageNumber} 
                    render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages} • Arrears Statement under ${isDue6thCPC ? '6th' : '7th'} CPC Rules`} 
                    fixed 
                />
            </Page>
        </Document>
    );
};

export default ArrearsPDFDocument;
