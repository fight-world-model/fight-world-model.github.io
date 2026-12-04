"""Rebuild the isolated reader from submission HTML without editing the submission."""
import argparse
from pathlib import Path
import re

pilot = Path(__file__).resolve().parent
parser = argparse.ArgumentParser()
parser.add_argument('--check', action='store_true')
args = parser.parse_args()
src = (pilot.parent / 'source/reader-source.html').read_text()
# Correct the pilot's control-representation row to the confirmed submission values.
old_control_row = '<tr><th scope="row">Spatial Proxy + Text</th>' + ''.join(f'<td>{v}</td>' for v in ['71.71', '68.40', '57.35', '80.16', '3.07', '46.37']) + '</tr>'
new_control_row = '<tr><th scope="row">Spatial Proxy + Text</th>' + ''.join(f'<td>{v}</td>' for v in ['96.72', '93.63', '92.43', '92.24', '2.78', '76.35']) + '</tr>'
assert src.count(old_control_row) + src.count(new_control_row) == 1, 'Review Spatial Proxy + Text source values'
src = src.replace(old_control_row, new_control_row)
# The chapter heading names the section; the figure retains its model title.
src, count = re.subn(r'(<h2 id="methodTitle"[^>]*>)Fight World Model(</h2>)', r'\1Method\2', src)
assert count == 1, 'Expected one Method chapter heading'

src = src.replace('<html lang="en">', '<html lang="en" data-pilot-chapter="interactive-preview">', 1)
src = src.replace('<head>', '<head><base href="../"><script>const $ = selector => document.querySelector(selector);</script>', 1)
src, count = re.subn(r'<script defer src="assets/js/opening\.js[^\"]*"></script>', '', src)
assert count == 1, 'Expected one original opening controller'
src = src.replace('assets/js/gallery.js?v=controller-heading', 'public-pilot/gallery.js?v=return-26')
src = src.replace('</head>', '<link rel="stylesheet" href="public-pilot/content.css?v=rules-film-59"><link rel="preload" href="public-pilot/fonts/DepartureMono-Regular.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="public-pilot/terminal-type.css?v=return-26"><script defer src="public-pilot/damage-variants.js?v=return-26"></script><script defer src="public-pilot/state-history.js?v=return-26"></script><script defer src="public-pilot/content.js?v=return-26"></script><script defer src="public-pilot/preview-workspace.js?v=return-26"></script><script defer src="public-pilot/results-tour.js?v=return-26"></script><link rel="stylesheet" href="public-pilot/results-world.css?v=return-26"><link rel="stylesheet" href="public-pilot/rules-mirror.css?v=return-26"><script defer src="public-pilot/combat-telemetry.js?v=return-26"></script><script defer src="public-pilot/tekken-events.js?v=return-26"></script><script defer src="public-pilot/combat-history.js?v=return-26"></script><script defer src="public-pilot/tekken-hud.js?v=return-26"></script><script defer src="public-pilot/results-world.js?v=return-26"></script></head>', 1)
src = src.replace('</head>', '<link rel="stylesheet" href="public-pilot/method-trace.css?v=routes-10"><script defer src="public-pilot/method-trace.js?v=routes-10"></script><link rel="stylesheet" href="public-pilot/method-evidence.css?v=routes-10"><script defer src="public-pilot/method-evidence.js?v=routes-10"></script></head>', 1)
# Evaluation keeps the original values and uses a shared, explicit column grid.
for panel, label_width, metrics in [('models', 22, 9), ('control', 28, 6), ('rules', 22, 6)]:
    start = src.index(f'<div id="eval-{panel}"')
    end = src.index('</section>', start) if panel == 'rules' else src.index(f'<div id="eval-{"control" if panel == "models" else "rules"}"', start)
    content = src[start:end]
    caption_titles = {
        'models': 'Comparison with Adapted Game World Models',
        'control': 'Interaction Fidelity across Control Representations',
        'rules': 'Interaction Fidelity under Rule Changes',
    }
    content, caption_count = re.subn(r'<caption>.*?</caption>', f'<caption>{caption_titles[panel]}</caption>', content, count=1)
    assert caption_count == 1
    widths = [21.5, 5.5, 6.5, 6, 8, 6.5, 13, 13, 10, 10] if panel == 'models' else [label_width] + [(100-label_width)/metrics] * metrics
    columns = '<colgroup>' + ''.join(f'<col style="width:{width:.6f}%">' for width in widths) + '</colgroup>'
    content = content.replace('<table>', '<table>' + columns, 1)
    if panel == 'rules':
        head = '<thead><tr class="eval-method-groups"><th scope="col" rowspan="2">Rule</th><th scope="colgroup" colspan="2">State tokens</th><th scope="colgroup" colspan="2">Text</th><th scope="colgroup" colspan="2" class="eval-fwm-group">FWM</th></tr><tr class="eval-metrics">' + ''.join('<th scope="col">HP MAE ↓</th><th scope="col">J<sub>rule</sub> ↑</th>' for _ in range(3)) + '</tr></thead>'
        content, count = re.subn(r'<thead>.*?</thead>', head, content, count=1)
        assert count == 1
        content = re.sub(r'<figcaption>([0-9.]+×) <span>(.*?)</span></figcaption>', r'<figcaption><strong>\1</strong><span>\2</span></figcaption>', content)
        content = content.replace('Three damage settings at frame 66. The table reports results across the evaluation set.', 'Examples: frame 066. Table metrics: full evaluation set.')
        # Lead with the quantitative result, matching the other two Evaluation tabs.
        examples_start = content.index('<div class="comparisons">')
        table_start = content.index('<div class="eval-scroll">', examples_start)
        table_end = content.index('</table></div>', table_start) + len('</table></div>')
        content = content[:examples_start] + content[table_start:table_end] + content[examples_start:table_start] + content[table_end:]
    src = src[:start] + content + src[end:]
src = src.replace('</head>', '<link rel="stylesheet" href="public-pilot/evaluation-layout.css?v=eval-4"></head>', 1)
gallery = (pilot.parent / 'assets/js/gallery.js').read_text()
source_hook = "    find('.gallery-source').textContent = (item.role ? item.role + '   /   ' : '') + item.label;"
assert gallery.count(source_hook) == 1
gallery = gallery.replace(source_hook, "    find('.gallery-source').textContent = section.id === 'lab' ? 'Rendered RGB' : (item.role ? item.role + '   /   ' : '') + item.label;")
hook = "    fighterMark.hidden = !bounds;"
assert gallery.count(hook) == 1, 'Replay hook location changed; review manually'
gallery = gallery.replace(hook, "    section.dispatchEvent(new CustomEvent('fwm-replay-frame', {detail:{item:selected,frame}}));\n" + hook)
# Pilot-only adaptation: reuse controls/pose logic with the selected lane's HP samples.
controller_hook = "    controllers.forEach((render, slot) => render(selected, slot, frame));"
assert gallery.count(controller_hook) == 1
gallery = gallery.replace(controller_hook, "    const readingItem = isRuleExperiment && window.fwmRuleItem ? window.fwmRuleItem(selected) : selected;\n    controllers.forEach((render, slot) => render(readingItem, slot, frame));")
listener_hook = "  function fillChoices(container, items, label, action, thumbnail) {"
assert gallery.count(listener_hook) == 1
gallery = gallery.replace(listener_hook, "  section.addEventListener('fwm-damage-select', () => { if (selected?.slug === 'damage') showPlayers(Number(seek.value) || 0); });\n" + listener_hook)
# Pilot Results opens with the visually led cross-game sequence; Rules are untouched.
mount_hook = "mountReplay(document.querySelector('#lab'), galleryCases.filter(c => c.group !== 'Rules'));"
assert gallery.count(mount_hook) == 1
gallery = gallery.replace(mount_hook, "const pilotGameOrder = ['Dead or Alive 6', 'Tekken 8', 'Street Fighter II'];\nmountReplay(document.querySelector('#lab'), galleryCases.filter(c => c.group !== 'Rules').sort((a,b) => pilotGameOrder.indexOf(a.game)-pilotGameOrder.indexOf(b.game)));" )
play_hook = "if (!visible || document.hidden) { media.pause(); return; }"
assert gallery.count(play_hook) == 1
gallery = gallery.replace(play_hook, "if (!visible || document.hidden || document.documentElement.dataset.pilotSuspended === 'true') { media.pause(); return; }")
visibility_hook = "  document.addEventListener('visibilitychange', setPlayback);"
assert gallery.count(visibility_hook) == 1
gallery = gallery.replace(visibility_hook, visibility_hook + "\n  new MutationObserver(setPlayback).observe(document.documentElement, {attributes:true,attributeFilter:['data-pilot-suspended']});")
tour_hook = "  function fillChoices(container, items, label, action, thumbnail) {"
assert gallery.count(tour_hook) == 1
gallery = gallery.replace(tour_hook, "  section.addEventListener('fwm-replay-refresh', () => showPlayers(Number(seek.value) || 0));\n  section.addEventListener('fwm-tour-complete', () => { wantsPlay = false; media.pause(); seekFrame(Number(seek.max)); });\n" + tour_hook)
if args.check:
    assert (pilot / 'gallery.js').read_text() == gallery, 'Pilot gallery hook differs from submission source'
else:
    (pilot / 'gallery.js').write_text(gallery)
output = pilot / 'reader.html'
if args.check:
    assert output.read_text() == src, 'reader.html differs; review and rebuild'
    print('Reader matches source + pilot wrapper')
else:
    output.write_text(src)
    print(output)
