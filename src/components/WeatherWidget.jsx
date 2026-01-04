import { getWeatherIcon, getWeatherDescription } from '../services/weather';

export default function WeatherWidget({ weather, language }) {
    if (!weather) return null;

    const icon = getWeatherIcon(weather.weathercode);
    const desc = getWeatherDescription(weather.weathercode, language);
    const temp = Math.round(weather.temperature);

    return (
        <div className="absolute top-2 left-2 z-[400] flex items-center gap-2 bg-slate-900/80 backdrop-blur border border-slate-700 rounded-lg p-2 pr-3 shadow-lg fade-in">
            <span className="text-2xl" role="img" aria-label={desc}>{icon}</span>
            <div className="flex flex-col">
                <span className="text-sm font-bold text-white leading-none">{temp}°C</span>
                <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wide leading-none mt-1">{desc}</span>
            </div>

            {/* Wind (Bonus) */}
            <div className="ml-2 pl-2 border-l border-slate-700 flex flex-col items-center">
                <span className="text-[10px] text-amber-500 font-bold">{weather.windspeed}</span>
                <span className="text-[8px] text-slate-500 uppercase">km/h</span>
            </div>
        </div>
    );
}
