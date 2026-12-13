// Price movement chart, shared by the Returns and Tracking Error pages.
// Every line is the % change of its price from its first day in the window, so items with very
// different prices share one axis.

// Lines on one shared date list (so hover lines up the same day across lines).
// A line that starts after the first line joins at the level of the highest line that day and then
// moves with its own price: drawn = (1 + join level) x (price / start price) - 1, so slopes compare.
// items: [{ name, color, data: [{ date, close }] }]. Returns { times, lines }.
function buildPriceMovement(items, fromDate, toDate) {
    const lines = items.map(item => {
        const byTime = new Map();
        item.data.forEach(row => {
            if (row.date >= fromDate && row.date <= toDate && row.close > 0) {
                byTime.set(row.date.getTime(), row);
            }
        });
        const rows = [...byTime.values()].sort((a, b) => a.date - b.date);
        return { name: item.name, color: item.color, rows: rows };
    }).filter(line => line.rows.length > 0);

    const times = [...new Set(lines.flatMap(line => line.rows.map(row => row.date.getTime())))]
        .sort((a, b) => a - b);

    // Price on each shared date: the last price on or before it; none before the first or after the last row
    lines.forEach(line => {
        const first = line.rows[0];
        const lastTime = line.rows[line.rows.length - 1].date.getTime();
        let next = 0;
        line.start = first.date;
        line.late = first.date.getTime() > times[0];
        line.points = times.map(time => {
            if (time < first.date.getTime() || time > lastTime) return null;
            while (next < line.rows.length && line.rows[next].date.getTime() <= time) next++;
            const row = line.rows[next - 1];
            return { price: row.close, priceDate: row.date, change: (row.close / first.close - 1) * 100 };
        });
    });

    // Join levels in start order, so a line can join one that itself joined late
    const placed = [];
    [...lines].sort((a, b) => a.start - b.start).forEach(line => {
        const index = times.indexOf(line.start.getTime());
        let highest = null;
        placed.forEach(other => {
            const point = other.points[index];
            if (point && (highest === null || point.y > highest.y)) highest = { y: point.y, name: other.name };
        });
        line.joinLevel = highest ? highest.y : 0;
        line.joinedName = line.late && highest ? highest.name : null;
        line.points.forEach(point => {
            if (point) point.y = ((1 + line.joinLevel / 100) * (1 + point.change / 100) - 1) * 100;
        });
        placed.push(line);
    });

    return { times: times, lines: lines };
}

// Draws the chart on canvas (replacing any chart already there) and returns it.
function drawPriceMovementChart(canvas, items, fromDate, toDate) {
    const existing = Chart.getChart(canvas);
    if (existing) existing.destroy();

    const { times, lines } = buildPriceMovement(items, fromDate, toDate);
    // "28 Sep 2023", the same as the hover box heading (en-GB would give "Sept")
    const day = date => `${String(date.getDate()).padStart(2, '0')} ${date.toLocaleString('en-US', { month: 'short' })} ${date.getFullYear()}`;
    const percent = value => `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;
    const notes = lines.filter(line => line.late).map(line => line.joinedName
        ? `${line.name} starts on ${day(line.start)} at ${percent(line.joinLevel)}, the level of ${line.joinedName} that day.`
        : `${line.name} starts on ${day(line.start)} at 0%.`);

    return new Chart(canvas, {
        type: 'line',
        data: {
            datasets: lines.map(line => ({
                label: line.name,
                data: times.map((time, i) => ({ x: time, y: line.points[i] ? line.points[i].y : null })),
                borderColor: line.color,
                backgroundColor: line.color,
                borderWidth: 2,
                fill: false,
                tension: 0,
                pointRadius: 0,
                pointHoverRadius: 4
            }))
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            plugins: {
                title: {
                    display: true,
                    text: `Price Movement - ${fromDate.toLocaleDateString()} to ${toDate.toLocaleDateString()}`,
                    font: { size: 16, weight: 'bold' }
                },
                subtitle: {
                    display: notes.length > 0,
                    text: notes,
                    color: '#666',
                    font: { style: 'italic' },
                    padding: { bottom: 8 }
                },
                legend: { display: true, position: 'top' },
                tooltip: {
                    filter: item => item.raw.y !== null,
                    itemSort: (a, b) => b.raw.y - a.raw.y,
                    callbacks: {
                        label: context => {
                            const line = lines[context.datasetIndex];
                            const point = line.points[context.dataIndex];
                            const since = line.late ? ` since ${day(line.start)}` : '';
                            const priceDay = point.priceDate.getTime() === context.raw.x ? '' : ` (${day(point.priceDate)})`;
                            return `${line.name}: ${percent(point.change)}${since} · price ${point.price.toFixed(2)}${priceDay}`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    type: 'time',
                    time: {
                        tooltipFormat: 'dd MMM yyyy',
                        displayFormats: { day: 'MMM dd', week: 'MMM dd', month: 'MMM yyyy', year: 'yyyy' }
                    },
                    title: { display: true, text: 'Date' }
                },
                y: {
                    title: { display: true, text: 'Change in price (%)' },
                    ticks: { callback: value => `${value}%` },
                    grid: { color: context => context.tick.value === 0 ? 'rgba(0,0,0,0.45)' : 'rgba(0,0,0,0.1)' }
                }
            }
        }
    });
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { buildPriceMovement };
}
