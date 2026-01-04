export async function fetchWeather(lat, lon) {
    try {
        const response = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`);
        if (!response.ok) throw new Error('Weather fetch failed');
        const data = await response.json();
        return data.current_weather;
    } catch (error) {
        console.error("Weather Error:", error);
        return null;
    }
}

export function getWeatherIcon(wmoCode) {
    // Basic mapping
    if (wmoCode === 0) return '☀️';
    if (wmoCode >= 1 && wmoCode <= 3) return '⛅';
    if (wmoCode >= 45 && wmoCode <= 48) return '🌫️';
    if (wmoCode >= 51 && wmoCode <= 67) return '🌧️';
    if (wmoCode >= 71 && wmoCode <= 77) return '❄️';
    if (wmoCode >= 80 && wmoCode <= 82) return '🌧️';
    if (wmoCode >= 95 && wmoCode <= 99) return '⛈️';
    return '❓';
}

export function getWeatherDescription(wmoCode, language = 'en') {
    const isIcelandic = language === 'is';

    switch (wmoCode) {
        case 0: return isIcelandic ? 'Heiðskírt' : 'Clear sky';
        case 1: return isIcelandic ? 'Léttbýjað' : 'Mainly clear';
        case 2: return isIcelandic ? 'Hálfskýjað' : 'Partly cloudy';
        case 3: return isIcelandic ? 'Alskýjað' : 'Overcast';
        case 45:
        case 48: return isIcelandic ? 'Þoka' : 'Fog';
        case 51:
        case 53:
        case 55: return isIcelandic ? 'Súld' : 'Drizzle';
        case 61:
        case 63:
        case 65: return isIcelandic ? 'Rigning' : 'Rain';
        case 71:
        case 73:
        case 75: return isIcelandic ? 'Snjókoma' : 'Snow';
        case 95: return isIcelandic ? 'Þrumuveður' : 'Thunderstorm';
        default: return isIcelandic ? 'Óvíst' : 'Unknown';
    }
}
