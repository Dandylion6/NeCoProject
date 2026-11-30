#version 330

in vec2 fragTexCoord;
in vec4 fragColor;

out vec4 outColor;

uniform sampler2D texture0;
uniform float time;
uniform float glitchStrength;
uniform float screenBrightness;

const float PI = 3.14159265359;
const int SMEAR_SAMPLES = 14;
const float SMEAR_STEP_UV = 1.0 / 255.0;
const float BLEED_STRENGTH = 0.5;
const vec3 LUMINANCE = vec3(0.2126, 0.7152, 0.0722);

void main()
{
    ivec2 size = textureSize(texture0, 0);
    ivec2 lastPixel = size - ivec2(1);
    ivec2 pixel = clamp(ivec2(fragTexCoord * vec2(size)), ivec2(0), lastPixel);

    // Evaluate the warp at the center of each source pixel.
    vec2 uv = (vec2(pixel) + 0.5) / vec2(size);
    vec2 warpedUV = uv;

    if (glitchStrength > 0.0)
    {
        float t = time * 7.6;

        warpedUV.x += sin((uv.y - t)           * 0.7 * PI) * glitchStrength * 1.60;
        warpedUV.x -= sin((uv.y - t - 104.018) * 2.0 * PI) * glitchStrength * 0.56;
        warpedUV.x += sin((uv.y + t - 19.62)   * 3.0 * PI) * glitchStrength * 0.30;

        warpedUV.y += sin((warpedUV.x - t + 28.035) * 0.8 * PI) * glitchStrength;
        warpedUV.y -= sin((warpedUV.x - t - 17.29)  * 1.6 * PI) * glitchStrength * 0.64;
        warpedUV.y += sin((warpedUV.x + t + 56.679) * 5.6 * PI) * glitchStrength * 0.23;
    }

    // Outside the picture, repeat the nearest edge pixel on either axis.
    ivec2 offset = ivec2(round((warpedUV - uv) * vec2(size)));
    ivec2 samplePixel = clamp(pixel + offset, ivec2(0), lastPixel);

    vec3 color = texelFetch(texture0, samplePixel, 0).rgb * fragColor.rgb;

    // Start the smear at the clamped position so the finished edge color stretches.
    for (int i = -SMEAR_SAMPLES; i < 0; ++i)
    {
        int offsetX = int(round(float(i) * SMEAR_STEP_UV * float(size.x)));
        int sampleX = max(samplePixel.x + offsetX, 0);
        ivec2 smearPixel = ivec2(sampleX, samplePixel.y);
        vec3 smearColor = texelFetch(texture0, smearPixel, 0).rgb * fragColor.rgb;

        float factor = 1.0 - float(abs(i)) / float(SMEAR_SAMPLES);
        float luminance = dot(smearColor, LUMINANCE);
        color = mix(color, smearColor, factor * factor * BLEED_STRENGTH * luminance);
    }

    outColor = vec4(color * screenBrightness, 1.0);
}