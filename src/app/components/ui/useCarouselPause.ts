import { useEffect, useRef, useState } from 'react';
import type { CarouselApi } from './carousel';

type PluginName = 'autoplay' | 'autoScroll';

const PLAY_EVENT = {
    autoplay: 'autoplay:play',
    autoScroll: 'autoScroll:play',
} as const;

/**
 * Pause du défilement automatique d'un carrousel Embla (plugin Autoplay ou AutoScroll).
 * Le plugin doit être créé avec `playOnInit: false` : c'est ce hook qui le démarre,
 * sauf si l'utilisateur a demandé à réduire les animations.
 */
export function useCarouselPause(api: CarouselApi, plugin: PluginName) {
    const [paused, setPaused] = useState(false);
    const pausedRef = useRef(paused);
    pausedRef.current = paused;

    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPaused(true);
    }, []);

    useEffect(() => {
        const instance = api?.plugins()[plugin];
        if (!api || !instance) return;
        if (paused) instance.stop();
        else instance.play();

        // Après un glisser ou une perte de focus, le plugin se relance seul : on le stoppe s'il est en pause
        const keepPaused = () => queueMicrotask(() => {
            if (pausedRef.current) instance.stop();
        });
        api.on(PLAY_EVENT[plugin], keepPaused);
        return () => {
            api.off(PLAY_EVENT[plugin], keepPaused);
        };
    }, [api, plugin, paused]);

    return { paused, toggle: () => setPaused((value) => !value) };
}
