"""Check the actual static site at phone and desktop widths."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def exercise(page):
    get = page.locator
    page.set_default_timeout(6500)
    get('#app').wait_for()
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    page.screenshot(path=ROOT / 'browser-checks' / f"{page.viewport_size['width']}.png")
    assert get('#gameTab').get_attribute('aria-selected') == 'true'
    assert get('#caseShare').inner_text() == '73.54%'
    assert get('#caseGrid .filled').count() == 74
    assert not get('#gameResult').is_visible()
    get('#guessRange').press('Home')
    assert get('#moneyGrid .filled').count() == 0
    get('#more').click()
    assert get('#guess').input_value() == '1'
    get('#guess').press('Enter')
    assert get('#moneyShare').inner_text() == '$0.87'
    assert get('#moneyGrid .filled').count() == 1
    assert 'Right to the nearest dollar' in get('#grade').inner_text()
    assert '95.32%' in get('#why').inner_text()
    assert page.url.endswith('#tab=game&year=2025&kind=C&view=answer')
    page.reload()
    get('#gameResult').wait_for()
    assert get('#grade').is_hidden()
    get('#seeApprovals').click()
    get('#debtRank').wait_for()
    assert 'Remissions' in get('#debtExplain').inner_text()
    assert 'CSV row 1475' in get('#debtDetail').inner_text()
    get('#playDecision').click()
    get('#gameView').wait_for()
    assert get('#gameKind').input_value() == 'C'
    get('#guess').fill('100.5')
    assert get('#checkGuess').is_disabled()
    get('#guess').fill('0')
    get('#checkGuess').click()
    assert '$1 low' in get('#grade').inner_text()
    get('#nextGame').click()
    assert get('#gameKind').input_value() == 'A'
    assert get('#guess').input_value() == '50'
    get('#showAnswer').click()
    assert get('#moneyShare').inner_text() == '$85.53'
    get('#gameYear').select_option('2008')
    get('#gameKind').select_option('D')
    assert get('#gameResult').is_hidden()
    get('#showAnswer').click()
    assert get('#moneyShare').inner_text() == '<$0.01'
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    get('#playAgain').click()
    assert get('#guessRange').evaluate('el => el === document.activeElement')
    get('#gameTab').press('ArrowRight')
    get('#figure').wait_for()
    assert '$2,850,554' in get('#figure').inner_text()
    assert get('.snap').count() == 6
    get('.snap').nth(-2).click()
    assert '$1,892,090' in get('#figure').inner_text()
    page.reload()
    get('#app').wait_for()
    assert '$1,892,090' in get('#figure').inner_text()
    get('#cases button').nth(1).click()
    assert '$173,861' in get('#figure').inner_text()
    assert get('#metadata a').get_attribute('href').endswith('.csv')
    get('#find').fill('2024-0002')
    assert 'overlapping' in get('#history').inner_text()
    get('#find').fill('zznonexistent')
    assert get('#paper').is_hidden()
    get('#reset').click()
    get('#kind').select_option('new')
    get('#year').select_option('2025')
    assert '517 report' in get('#total').inner_text()
    get('#lossTab').press('ArrowRight')
    get('#claimSheet').wait_for()
    assert get('#claimTab').get_attribute('aria-selected') == 'true'
    assert '1,144 rows' in get('#csum').inner_text()
    assert get('#annual').get_attribute('href').endswith('2026.csv')
    assert '417 rows' in get('#ranks summary').first.inner_text()
    get('#moreClaims').click()
    assert get('#ranks summary').count() == 14
    get('#dollars').click()
    assert '$386,112,000' in get('#ranks summary').first.inner_text()
    get('#examples button').first.click()
    assert '218 rows' in get('#csum').inner_text()
    get('#ranks summary').first.click()
    get('.evidence').first.wait_for()
    assert 'CSV row' in get('.evidence').first.inner_text()
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    shared = page.url
    get('#lossTab').click()
    assert '517 report' in get('#total').inner_text()
    page.go_back()
    get('#claimSheet').wait_for()
    assert page.url == shared
    page.reload()
    get('#claimSheet').wait_for()
    assert get('#cq').input_value() == 'vehicle'
    assert get('#dollars').get_attribute('aria-pressed') == 'true'
    get('#cq').fill('noresultsatall')
    assert 'No match' in get('#csum').inner_text()
    get('#cclear').click()
    get('#cy').select_option('2024')
    get('#cd').select_option('No department listed')
    assert '182 rows' in get('#csum').inner_text()
    assert get('#annual').get_attribute('href').endswith('2024.csv')
    get('#claimTab').press('ArrowRight')
    get('.decision').first.wait_for()
    assert '7,830,198' in get('.decision').first.inner_text()
    get('#debtCash').click()
    assert '$10,857,812,010' in get('.decision').first.inner_text()
    get('.decision').last.click()
    assert 'CSV row' in get('#debtDetail').inner_text()
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    selected = get('#debtExplain').inner_text()
    page.reload()
    get('#debtExplain').wait_for()
    assert selected == get('#debtExplain').inner_text()
    get('#debtYear').select_option('2008')
    assert '2008–09' in get('#debtExplain').inner_text()
    previous = page.url
    get('#how').click()
    assert get('#method').evaluate("d => d.open")
    assert page.url == previous
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")


def main():
    (ROOT / 'browser-checks').mkdir(exist_ok=True)
    handler = partial(SimpleHTTPRequestHandler, directory=str(ROOT / 'dist'))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pl:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pl.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
        try:
            for width in (320, 390, 1280):
                errors = []
                page = browser.new_page(viewport={'width': width, 'height': 850})
                page.on('pageerror', lambda error: errors.append(str(error)))
                page.route('**/assets/tool-metrics.js', lambda r: r.fulfill(body=''))
                page.goto(f'http://127.0.0.1:{server.server_port}/')
                exercise(page)
                assert not errors, errors
                page.close()
        finally:
            browser.close()
            server.shutdown()


if __name__ == '__main__':
    main()
