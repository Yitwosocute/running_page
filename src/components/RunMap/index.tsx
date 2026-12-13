import MapboxLanguage from '@mapbox/mapbox-gl-language';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import MapView, {
  FullscreenControl,
  Layer,
  NavigationControl,
  Source,
} from 'react-map-gl';
import type { MapboxMap, MapRef } from 'react-map-gl';
import useActivities from '@/hooks/useActivities';
import {
  IS_CHINESE,
  LIGHTS_ON,
  LINE_OPACITY,
  MAPBOX_TOKEN,
  MAP_HEIGHT,
  MAP_LAYER_LIST,
  PRIVACY_MODE,
  ROAD_LABEL_DISPLAY,
  USE_DASH_LINE,
} from '@/utils/const';
import { geoJsonForMap, routeBounds } from '@/utils/utils';
import type { RouteCollection } from '@/utils/utils';
import RunMarker from './RunMarker';
import LightsControl from './LightsControl';
import RunMapButtons from './RunMapButtons';
import styles from './style.module.css';
import './mapbox.css';

const defaultView = { longitude: 20, latitude: 20, zoom: 3 };
const routeFitOptions = { padding: 48, maxZoom: 16 };
const offlineStyle: ReturnType<MapRef['getStyle']> = {
  version: 8,
  sources: {},
  layers: [
    {
      id: 'background',
      type: 'background',
      paint: { 'background-color': '#19191b' },
    },
  ],
};
const locale = {
  'FullscreenControl.Enter': '全屏',
  'FullscreenControl.Exit': '退出全屏',
  'NavigationControl.ZoomIn': '放大',
  'NavigationControl.ZoomOut': '缩小',
  'Map.Title': '跑步地图',
};

const RunMap = ({
  geoData,
  visible,
}: {
  geoData: RouteCollection;
  visible: boolean;
}) => {
  const { countries, provinces } = useActivities();
  const [map, setMap] = useState<MapRef | null>(null);
  const observer = useRef<ResizeObserver>();
  const styleReady = useRef(false);
  const originalVisibility = useRef(new Map<string, 'visible' | 'none'>());
  const [lights, setLights] = useState(!PRIVACY_MODE && LIGHTS_ON);
  const [simpleBase, setSimpleBase] = useState(false);
  const [offline, setOffline] = useState(PRIVACY_MODE);
  const [isBigMap, setBigMap] = useState(false);
  const [replay, setReplay] = useState(0);
  const [progress, setProgress] = useState<{
    data: RouteCollection;
    replay: number;
    count: number;
  }>();

  const attachMap = useCallback((ref: MapRef | null) => {
    observer.current?.disconnect();
    setMap(ref);
    if (!ref) return;
    const map = ref.getMap();
    const container = map.getContainer();
    observer.current = new ResizeObserver(() => {
      if (container.clientWidth && container.clientHeight) map.resize();
    });
    observer.current.observe(container);
    setBigMap(map.getZoom() <= 3);
    if (IS_CHINESE && !PRIVACY_MODE) {
      map.addControl(new MapboxLanguage({ defaultLanguage: 'zh-Hans' }));
    }
  }, []);

  const setBaseVisibility = useCallback(
    (rawMap: MapboxMap) => {
      for (const layer of rawMap.getStyle()?.layers ?? []) {
        if (
          'source' in layer &&
          (layer.source === 'routes' || layer.source === 'boundaries')
        )
          continue;
        if (layer.type === 'custom') continue;
        const current = layer.layout?.visibility ?? 'visible';
        if (!originalVisibility.current.has(layer.id))
          originalVisibility.current.set(layer.id, current);
        const hideRoadLabel =
          !ROAD_LABEL_DISPLAY && MAP_LAYER_LIST.includes(layer.id);
        // Both basemaps reuse the same data sources and tiles.
        const hideDetail =
          simpleBase && (layer.type === 'symbol' || layer.type === 'line');
        const visibility =
          !lights || hideRoadLabel || hideDetail
            ? 'none'
            : originalVisibility.current.get(layer.id);
        if (visibility !== current)
          rawMap.setLayoutProperty(layer.id, 'visibility', visibility);
      }
    },
    [lights, simpleBase]
  );
  useEffect(() => {
    if (map && styleReady.current) setBaseVisibility(map.getMap());
  }, [map, setBaseVisibility]);

  const camera = useMemo(() => {
    const bounds = routeBounds(geoData);
    if (!bounds) return null;
    const [[west, south], [east, north]] = bounds;
    return west === east && south === north
      ? { longitude: west, latitude: south, zoom: routeFitOptions.maxZoom }
      : { bounds, fitBoundsOptions: routeFitOptions };
  }, [geoData]);
  const framedCamera = useRef(camera);
  useEffect(() => {
    if (!map || !visible || framedCamera.current === camera) return;
    framedCamera.current = camera;
    if (!camera) return;
    map.resize();
    if (camera.bounds) {
      map.fitBounds(camera.bounds, { ...routeFitOptions, duration: 0 });
    } else {
      map.jumpTo({
        center: [camera.longitude, camera.latitude],
        zoom: camera.zoom,
      });
    }
  }, [map, visible, camera]);

  const total = geoData.features.length;
  const step = Math.ceil(total / 20);
  useEffect(() => {
    if (total < 2) return;
    let count = step;
    const timer = window.setInterval(() => {
      count = Math.min(count + step, total);
      setProgress({ data: geoData, replay, count });
      if (count === total) window.clearInterval(timer);
    }, 100);
    return () => window.clearInterval(timer);
  }, [geoData, replay, step, total]);
  const limit =
    progress?.data === geoData && progress.replay === replay
      ? progress.count
      : step;
  const routes = useMemo<RouteCollection>(
    () =>
      limit < total
        ? {
            type: 'FeatureCollection',
            features: geoData.features.slice(0, limit),
          }
        : geoData,
    [geoData, limit, total]
  );

  const showBoundaries = IS_CHINESE && isBigMap && lights;
  const boundaries = useMemo(
    () => (showBoundaries ? geoJsonForMap() : undefined),
    [showBoundaries]
  );
  const singleRoute = total === 1 ? geoData.features[0].geometry : undefined;
  const line =
    singleRoute?.type === 'LineString' ? singleRoute.coordinates : undefined;
  const start = line?.[0];
  const end = line?.[line.length - 1];

  return (
    <div className={styles.map}>
      <MapView
        initialViewState={camera ?? defaultView}
        onStyleData={({ target }) => {
          if (styleReady.current) return;
          styleReady.current = true;
          setBaseVisibility(target);
        }}
        onZoomEnd={({ viewState }) => setBigMap(viewState.zoom <= 3)}
        onError={() => {
          if (!styleReady.current) setOffline(true);
        }}
        style={{ width: '100%', height: `var(--map-height, ${MAP_HEIGHT}px)` }}
        mapStyle={offline ? offlineStyle : 'mapbox://styles/mapbox/dark-v10'}
        locale={locale}
        RTLTextPlugin={PRIVACY_MODE ? '' : undefined}
        ref={attachMap}
        mapboxAccessToken={MAPBOX_TOKEN}
      >
        <RunMapButtons
          simpleBase={PRIVACY_MODE || offline ? undefined : simpleBase}
          onSwitchBase={() => setSimpleBase(!simpleBase)}
          onReplay={total > 1 ? () => setReplay(replay + 1) : undefined}
        />
        <Source id="routes" type="geojson" data={routes}>
          <Layer
            id="runs2"
            type="line"
            paint={{
              'line-color': ['get', 'color'],
              'line-width': isBigMap && lights ? 1 : 2,
              'line-dasharray':
                USE_DASH_LINE && !singleRoute && !isBigMap ? [2, 2] : [1, 0],
              'line-opacity':
                singleRoute || isBigMap || !lights ? 1 : LINE_OPACITY,
            }}
            layout={{ 'line-join': 'round', 'line-cap': 'round' }}
          />
          <Layer
            id="run-points"
            type="circle"
            paint={{ 'circle-radius': 5, 'circle-color': ['get', 'color'] }}
          />
        </Source>
        {boundaries && (
          <Source id="boundaries" type="geojson" data={boundaries}>
            <Layer
              id="province"
              type="fill"
              beforeId="runs2"
              paint={{ 'fill-color': '#ededed', 'fill-opacity': 0.14 }}
              filter={['in', 'name', ...provinces]}
            />
            <Layer
              id="countries"
              type="fill"
              beforeId="runs2"
              paint={{
                'fill-color': '#ededed',
                'fill-opacity': [
                  'case',
                  ['==', ['get', 'name'], '中国'],
                  0.03,
                  0.08,
                ],
              }}
              filter={['in', 'name', ...countries]}
            />
          </Source>
        )}
        {start && end && (
          <RunMarker
            startLon={start[0]}
            startLat={start[1]}
            endLon={end[0]}
            endLat={end[1]}
          />
        )}
        <FullscreenControl />
        {!PRIVACY_MODE && (
          <LightsControl setLights={setLights} lights={lights} />
        )}
        <NavigationControl showCompass={false} position="bottom-right" />
      </MapView>
    </div>
  );
};

export default RunMap;
