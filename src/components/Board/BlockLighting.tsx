import {useTheme} from '@mui/material/styles';
import {useEffect, useRef} from 'react';

// Four sloped faces around an open rectangle, viewed straight down.
// The open centre leaves every gameplay pixel to the DOM.
const vertexSource = `#version 300 es
uniform vec2 size;
uniform vec2 rim;
uniform vec3 rimLight;
out vec3 light;
const vec2 corners[4] = vec2[4](vec2(0,1), vec2(1,1), vec2(1,0), vec2(0,0));
const int triangles[6] = int[6](0,1,2,2,1,3);
void main() {
    int face = gl_VertexID / 6;
    int vertex = triangles[gl_VertexID % 6];
    vec2 a = corners[face];
    vec2 b = corners[(face + 1) % 4];
    float raised = float(vertex / 2);
    vec2 corner = vertex % 2 == 0 ? a : b;
    vec2 pos = mix(corner, 1.0 - corner, rim / size * raised);
    vec2 edge = b - a;
    vec3 normal = normalize(vec3(-edge.y, edge.x, 0.8));
    float diffuse = max(dot(normal, normalize(vec3(-0.5, 0.8, 0.6))), 0.0);
    light = mix(vec3(0.025,0.08,0.14), rimLight, diffuse)
        * mix(0.74, 1.0, raised);
    gl_Position = vec4(pos * 2.0 - 1.0, -0.2 * raised, 1.0);
}`;
const fragmentSource = `#version 300 es
precision mediump float;
in vec3 light;
out vec4 color;
void main() { color = vec4(light, 1.0); }`;

export function BlockLighting() {
    const accent = useTheme().palette.primary.main;
    const ref = useRef<HTMLCanvasElement>(null);
    useEffect(() => {
        const canvas = ref.current;
        const board = canvas?.parentElement;
        if (!canvas || !board || !window.WebGL2RenderingContext || !window.ResizeObserver) return;
        const gl = canvas.getContext('webgl2', {
            alpha: true, depth: false, stencil: false, antialias: false,
            powerPreference: 'low-power', failIfMajorPerformanceCaveat: true,
        });
        if (!gl) return;
        const program = gl.createProgram();
        if (!program) return;
        for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]] as const) {
            const shader = gl.createShader(type);
            if (!shader) continue;
            gl.shaderSource(shader, source);
            gl.compileShader(shader);
            gl.attachShader(program, shader);
            gl.deleteShader(shader);
        }
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            gl.deleteProgram(program);
            return;
        }
        gl.useProgram(program);
        const rgb = parseInt(accent.slice(1), 16);
        gl.uniform3f(gl.getUniformLocation(program, 'rimLight'),
            ((rgb >> 16) & 255) / 255, ((rgb >> 8) & 255) / 255, (rgb & 255) / 255);
        const size = gl.getUniformLocation(program, 'size');
        const rim = gl.getUniformLocation(program, 'rim');
        const blocks = board.querySelectorAll<HTMLElement>(':scope > .block');
        function draw() {
            if (!gl || !canvas || gl.isContextLost()) return;
            const area = canvas.getBoundingClientRect();
            if (!area.width || !area.height) return;
            const scale = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.round(area.width * scale);
            canvas.height = Math.round(area.height * scale);
            gl.clear(gl.COLOR_BUFFER_BIT);
            for (const block of blocks) {
                const box = block.getBoundingClientRect();
                const x = Math.round((box.left - area.left) * scale);
                const y = Math.round((area.bottom - box.bottom) * scale);
                const width = Math.round((box.right - area.left) * scale) - x;
                const height = Math.round((area.bottom - box.top) * scale) - y;
                gl.viewport(x, y, width, height);
                gl.uniform2f(size, width, height);
                const border = parseFloat(getComputedStyle(block).borderTopWidth) * scale;
                gl.uniform2f(rim, border, border);
                gl.drawArrays(gl.TRIANGLES, 0, 24);
            }
        }
        const observer = new ResizeObserver(draw);
        observer.observe(board);
        for (const block of blocks) observer.observe(block);
        return () => {
            observer.disconnect();
            gl.deleteProgram(program);
        };
    }, [accent]);
    return <canvas ref={ref} className="block-lighting" aria-hidden="true"/>;
}
